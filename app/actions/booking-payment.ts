'use server';

import { revalidatePath } from 'next/cache';
import db from '@/lib/db';
import { ActionResponse } from '@/lib/types';
import Razorpay from 'razorpay';
import crypto from 'crypto';

export async function initiateBookingPayment(bookingId: string): Promise<ActionResponse<any>> {
    try {
        const booking = db.prepare(`
            SELECT b.*, pl.name as parkingLotName, pl.location
            FROM customer_bookings b
            JOIN parking_lots pl ON b.parkingLotId = pl.id
            WHERE b.id = ?
        `).get(bookingId) as any;
        
        if (!booking) {
            return { success: false, error: 'Booking not found' };
        }

        if (booking.paymentStatus === 'PAID') {
             return { success: false, error: 'Booking is already paid' };
        }

        const amountInPaise = Math.round(booking.totalCharge * 100);

        if (amountInPaise <= 0) {
            return { success: false, error: 'Invalid amount to pay' };
        }

        // Initialize Razorpay
        if (!process.env.RAZORPAY_KEY_ID || !process.env.RAZORPAY_KEY_SECRET) {
            return { success: false, error: 'Payment gateway not configured' };
        }

        const razorpay = new Razorpay({
            key_id: process.env.RAZORPAY_KEY_ID,
            key_secret: process.env.RAZORPAY_KEY_SECRET,
        });

        // Create Order
        const order = await razorpay.orders.create({
            amount: amountInPaise,
            currency: 'INR',
            receipt: `book_${bookingId.substring(0, 10)}`,
            notes: {
                bookingId: bookingId,
                customerId: booking.customerId,
                vehiclePlate: booking.vehiclePlate
            }
        });

        if (!order) {
            return { success: false, error: 'Failed to create payment order' };
        }

        return {
            success: true,
            data: {
                orderId: order.id,
                amount: amountInPaise,
                currency: order.currency,
                keyId: process.env.RAZORPAY_KEY_ID,
                bookingDetails: {
                    lotName: booking.parkingLotName,
                    plate: booking.vehiclePlate,
                    duration: booking.duration,
                    totalCharge: booking.totalCharge
                }
            }
        };

    } catch (error) {
        console.error('Initiate Booking Payment Error:', error);
        return { success: false, error: (error as Error).message || 'Payment initiation failed' };
    }
}

export async function verifyBookingPayment(
    paymentId: string,
    orderId: string,
    signature: string,
    bookingId: string
): Promise<ActionResponse<any>> {
    try {
        const secret = process.env.RAZORPAY_KEY_SECRET;
        if (!secret) throw new Error('Razorpay secret not found');

        const generated_signature = crypto
            .createHmac('sha256', secret)
            .update(orderId + "|" + paymentId)
            .digest('hex');

        if (generated_signature !== signature) {
            throw new Error('Payment verification failed');
        }

        // Update Booking Status to 'BOOKED' (Confirmed) and paymentStatus to 'PAID'
        const stmt = db.prepare(`
            UPDATE customer_bookings 
            SET status = 'BOOKED', paymentStatus = 'PAID', razorpayPaymentId = ?
            WHERE id = ? AND paymentStatus != 'PAID'
        `);

        const result = stmt.run(paymentId, bookingId);

        if (result.changes === 0) {
            throw new Error('Booking not found or update failed');
        }

        revalidatePath('/customer/dashboard');
        revalidatePath('/customer/bookings');
        
        return { success: true };

    } catch (error) {
        console.error('Verify Booking Payment Error:', error);
        return { success: false, error: (error as Error).message };
    }
}
