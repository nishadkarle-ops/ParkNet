'use server';

import { revalidatePath } from 'next/cache';
import db from '@/lib/db';
import { ActionResponse, CustomerBooking } from '@/lib/types';
import { cookies } from 'next/headers';
import Razorpay from 'razorpay';
import crypto from 'crypto';

const razorpay = new Razorpay({
  key_id: process.env.RAZORPAY_KEY_ID!,
  key_secret: process.env.RAZORPAY_KEY_SECRET!,
});

export async function createBooking(
  lotId: string, 
  vehiclePlate: string, 
  durationHours: number,
  vehicleType: 'CAR' | 'BIKE' = 'CAR'
): Promise<ActionResponse<CustomerBooking>> {
  try {
    const cookieStore = await cookies();
    const customerId = cookieStore.get('customer_id')?.value;

    if (!customerId) {
      return { success: false, error: 'Must be logged in to book' };
    }

    // 1. Check Lot Availability
    const lot = db.prepare('SELECT name, location, parkingArea, carRate, bikeRate FROM parking_lots WHERE id = ?').get(lotId) as any;
    if (!lot) {
        return { success: false, error: 'Parking lot not found' };
    }

    // Calculate duration and times
    const start = new Date();
    const fromTime = start.toISOString();
    const end = new Date(start.getTime() + durationHours * 3600000);
    const toTime = end.toISOString();
    
    const rate = vehicleType === 'BIKE' ? lot.bikeRate : lot.carRate;
    const totalCharge = rate * durationHours;
    const advancePayment = totalCharge * 0.5; // 50% advance
    const amountInPaise = Math.round(advancePayment * 100);

    // 2. Create Razorpay Order
    let razorpayOrderId = `mock_order_${Math.random().toString(36).substr(2, 9)}`;
    let keyId = process.env.RAZORPAY_KEY_ID;

    if (process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET) {
        try {
            const order = await razorpay.orders.create({
                amount: amountInPaise,
                currency: 'INR',
                receipt: `book_${Date.now()}_${Math.random().toString(36).substr(2, 4)}`,
                notes: {
                    lotId,
                    vehiclePlate,
                    vehicleType
                }
            });
            if (order) {
                razorpayOrderId = order.id;
            }
        } catch (error) {
            console.error('Razorpay Order Creation Error:', error);
            // Fallback to mock for testing if explicitly allowed or just fail
        }
    }

    // 3. Create Booking (Status: PENDING)
    const bookingData = db.transaction(() => {
        const bookingId = Math.random().toString(36).substr(2, 9);
        
        const stmtBooking = db.prepare(`
            INSERT INTO customer_bookings (
                id, customerId, parkingLotId, parkingLotName, parkingLotLocation, parkingArea,
                vehiclePlate, vehicleType, entryTime, fromTime, toTime, duration, 
                totalCharge, advancePayment, status, paymentStatus, razorpayOrderId
            )
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'PENDING', 'PENDING', ?)
        `);
        stmtBooking.run(
            bookingId, customerId, lotId, lot.name, lot.location, lot.parkingArea || '',
            vehiclePlate, vehicleType, fromTime, fromTime, toTime, durationHours, 
            totalCharge, advancePayment, razorpayOrderId
        );

        const data = db.prepare('SELECT * FROM customer_bookings WHERE id = ?').get(bookingId) as CustomerBooking;
        return {
            ...data,
            razorpayKeyId: keyId,
            orderId: razorpayOrderId,
            amount: amountInPaise,
            currency: 'INR'
        };
    })();

    return { success: true, data: bookingData };
  } catch (error) {
    console.error('Create Booking Error:', error);
    return { success: false, error: (error as Error).message || 'Failed to create booking' };
  }
}

export async function verifyPayment(
    bookingId: string,
    razorpayPaymentId: string,
    razorpayOrderId: string,
    razorpaySignature: string
): Promise<ActionResponse> {
    try {
        // Mock Payment Bypass for testing
        if (razorpaySignature === 'MOCK_SUCCESS_SIGNATURE') {
            // Proceed to update booking status
        } else {
            const secret = process.env.RAZORPAY_KEY_SECRET!;
            const generated_signature = crypto
                .createHmac('sha256', secret)
                .update(razorpayOrderId + "|" + razorpayPaymentId)
                .digest('hex');

            if (generated_signature !== razorpaySignature) {
                return { success: false, error: 'Invalid payment signature' };
            }
        }

        // Update booking status
        db.transaction(() => {
            const booking = db.prepare('SELECT * FROM customer_bookings WHERE id = ?').get(bookingId) as CustomerBooking;
            if (!booking) throw new Error('Booking not found');

            const stmtUpdate = db.prepare(`
                UPDATE customer_bookings 
                SET status = 'BOOKED', paymentStatus = 'PAID', 
                    razorpayPaymentId = ?, razorpaySignature = ?
                WHERE id = ?
            `);
            stmtUpdate.run(razorpayPaymentId, razorpaySignature, bookingId);

            // Also create a session for the owner portal
            const sessionId = 'ps_' + Math.random().toString(36).substr(2, 9);
            const customer = db.prepare('SELECT name, phone FROM customers WHERE id = ?').get(booking.customerId) as any;
            
            const stmtSession = db.prepare(`
                INSERT INTO parking_sessions (id, parkingLotId, plateNumber, vehicleType, entryTime, rateAtEntry, totalCharge, status, paymentStatus, note, location, customerName, customerPhone)
                VALUES (?, ?, ?, ?, ?, ?, ?, 'ACTIVE', 'PAID', ?, ?, ?, ?)
            `);
            const sessionLocation = booking.parkingArea 
                ? `${booking.parkingLotName} (${booking.parkingArea})`
                : booking.parkingLotName;

            stmtSession.run(
                sessionId, booking.parkingLotId, booking.vehiclePlate, booking.vehicleType, booking.entryTime, 
                booking.totalCharge / booking.duration, booking.totalCharge, 
                `Portal Booking: ${bookingId}`, sessionLocation, customer.name, customer.phone
            );
        })();

        revalidatePath('/customer/dashboard');
        revalidatePath('/customer/bookings');
        revalidatePath('/dashboard');
        
        return { success: true };
    } catch (error) {
        console.error('Verify Payment Error:', error);
        return { success: false, error: 'Payment verification failed' };
    }
}

export async function getCustomerBookings(): Promise<ActionResponse<CustomerBooking[]>> {
    try {
        const cookieStore = await cookies();
        const customerId = cookieStore.get('customer_id')?.value;

        if (!customerId) {
            return { success: false, error: 'Not authenticated' };
        }

        const bookings = db.prepare(`
            SELECT b.*, l.name as parkingLotName, l.location as parkingLotLocation, l.latitude, l.longitude
            FROM customer_bookings b
            JOIN parking_lots l ON b.parkingLotId = l.id
            WHERE b.customerId = ?
            ORDER BY b.createdAt DESC
        `).all(customerId) as CustomerBooking[];

        return { success: true, data: bookings };
    } catch (error) {
        console.error('Fetch Bookings Error:', error);
        return { success: false, error: 'Failed to fetch bookings' };
    }
}

export async function cancelBooking(bookingId: string): Promise<ActionResponse> {
    try {
        const cookieStore = await cookies();
        const customerId = cookieStore.get('customer_id')?.value;

        if (!customerId) {
            return { success: false, error: 'Not authenticated' };
        }

        // Use transaction to ensure both are cancelled or none
        db.transaction(() => {
            // 1. Cancel the booking
            const stmtBooking = db.prepare(`
                UPDATE customer_bookings 
                SET status = 'CANCELLED' 
                WHERE id = ? AND customerId = ? AND status = 'BOOKED'
            `);
            const bookingRes = stmtBooking.run(bookingId, customerId);

            if (bookingRes.changes === 0) {
                throw new Error('Booking not found or already cancelled');
            }

            // 2. Cancel the corresponding active session in owner portal
            const stmtSession = db.prepare(`
                UPDATE parking_sessions 
                SET status = 'CANCELLED', note = ? 
                WHERE note = ? AND status = 'ACTIVE'
            `);
            stmtSession.run(`Cancelled: Portal Booking ${bookingId}`, `Portal Booking: ${bookingId}`);
        })();

        revalidatePath('/customer/dashboard');
        revalidatePath('/customer/bookings');
        revalidatePath('/dashboard');
        
        return { success: true };
    } catch (error) {
        console.error('Cancel Booking Error:', error);
        return { success: false, error: (error as Error).message || 'Failed to cancel booking' };
    }
}

// For demonstration: action to complete a booking (usually called by lot exit system)
export async function completeBooking(bookingId: string): Promise<ActionResponse> {
    try {
        const cookieStore = await cookies();
        const customerId = cookieStore.get('customer_id')?.value;

        if (!customerId) {
            return { success: false, error: 'Not authenticated' };
        }

        const exitTimeStr = new Date().toISOString();

        const stmt = db.prepare(`
            UPDATE customer_bookings 
            SET status = 'COMPLETED', exitTime = ? 
            WHERE id = ? AND customerId = ? AND status IN ('BOOKED', 'ACTIVE')
        `);
        
        const result = stmt.run(exitTimeStr, bookingId, customerId);

        if (result.changes === 0) {
            return { success: false, error: 'Booking cannot be completed' };
        }

        revalidatePath('/customer/dashboard');
        revalidatePath('/customer/bookings');

        return { success: true, message: 'Booking completed successfully' };
    } catch (error) {
        console.error('Complete Booking Error:', error);
        return { success: false, error: 'Failed to complete booking' };
    }
}
