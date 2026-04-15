'use server';

import { revalidatePath } from 'next/cache';
import db from '@/lib/db';
import { ActionResponse } from '@/lib/types';
import Razorpay from 'razorpay';
import crypto from 'crypto';
import { isValidPlate } from '@/lib/plate-utils';

// -- Part 6: Reservation System --

export async function initiateReservation(
  lotId: string, 
  plateNumber: string, 
  startTime: string // ISO String
): Promise<ActionResponse<any>> {
  try {
    // 0. Validate plate format
    if (!isValidPlate(plateNumber)) {
        return { success: false, error: 'Invalid license plate format. Expected: AA-00-AA-0000' };
    }

    const start = new Date(startTime);
    const now = new Date();
    
    // 0. Cleanup Expired Pending Reservations (older than 15 mins)
    db.prepare(`
        UPDATE reservations 
        SET status = 'CANCELLED' 
        WHERE status = 'PENDING' 
        AND createdAt < datetime('now', '-15 minutes')
    `).run();

    // 1. Validate Start Time
    const diffMinutes = (start.getTime() - now.getTime()) / 60000;
    if (diffMinutes < -5 || diffMinutes > 60) {
        return { success: false, error: 'Reservation time must be within the next 60 minutes.' };
    }

    // 2. Calculate End Time (1 Hour Validity)
    const end = new Date(start.getTime() + 60 * 60 * 1000);

    // 3. Check for existing active reservation for this plate
    const existing = db.prepare(`
        SELECT * FROM reservations 
        WHERE plateNumber = ? 
        AND status IN ('PENDING', 'PAID')
        AND endTime > ?
    `).get(plateNumber, now.toISOString());

    if (existing) {
        return { success: false, error: 'Vehicle already has an active or pending reservation.' };
    }

    // 4. Check Lot Availability
    const lot = db.prepare('SELECT * FROM parking_lots WHERE id = ?').get(lotId) as any;
    if (!lot) {
        return { success: false, error: 'Parking lot not found' };
    }

    const activeSessions = db.prepare("SELECT COUNT(*) as count FROM parking_sessions WHERE parkingLotId = ? AND status = 'ACTIVE'").get(lotId) as any;
    const activeReservations = db.prepare(`
        SELECT COUNT(*) as count FROM reservations 
        WHERE parkingLotId = ? 
        AND status IN ('PAID', 'PENDING') 
        AND endTime > ?
    `).get(lotId, now.toISOString()) as any;

    const totalOccupied = activeSessions.count + activeReservations.count;
    
    if (totalOccupied >= lot.totalSlots) {
        return { success: false, error: 'Parking lot is full (including reservations).' };
    }

    // 5. Calculate Price
    const price = lot.reservationPrice || lot.hourlyRate;
    const amountInPaise = Math.round(price * 100);

    // 6. Initialize Razorpay
    if (!process.env.RAZORPAY_KEY_ID || !process.env.RAZORPAY_KEY_SECRET) {
        return { success: false, error: 'Razorpay keys not configured' };
    }

    const razorpay = new Razorpay({
        key_id: process.env.RAZORPAY_KEY_ID,
        key_secret: process.env.RAZORPAY_KEY_SECRET,
    });

    // 7. Create Razorpay Order (ASYNC - outside transaction)
    const order = await razorpay.orders.create({
        amount: amountInPaise,
        currency: 'INR',
        receipt: `res_${Date.now()}`,
        notes: {
            lotId,
            plateNumber
        }
    });

    if (!order) {
        return { success: false, error: 'Failed to create Razorpay order' };
    }

    // 8. Create Pending Reservation in DB (SYNC transaction)
    const reservation = db.transaction(() => {
        const reservationId = Math.random().toString(36).substr(2, 9);
        
        const stmt = db.prepare(`
            INSERT INTO reservations (id, parkingLotId, plateNumber, startTime, endTime, price, status)
            VALUES (?, ?, ?, ?, ?, ?, 'PENDING')
        `);
        
        stmt.run(reservationId, lotId, plateNumber, start.toISOString(), end.toISOString(), price);

        return {
            orderId: order.id,
            reservationId: reservationId,
            amount: amountInPaise,
            currency: order.currency,
            keyId: process.env.RAZORPAY_KEY_ID,
            prefill: {
                contact: '9999999999', // Placeholder
                email: 'user@example.com' // Placeholder
            }
        };
    })();

    return { success: true, data: reservation };

  } catch (error) {
    console.error('Initiate Reservation Error:', error);
    return { success: false, error: (error as Error).message || 'Failed to initiate reservation' };
  }
}

export async function completeReservation(
    paymentId: string,
    orderId: string,
    signature: string,
    reservationId: string
): Promise<ActionResponse<any>> {
    try {
        // 1. Verify Signature
        const secret = process.env.RAZORPAY_KEY_SECRET;
        if (!secret) throw new Error('Razorpay secret not found');

        const generated_signature = crypto
            .createHmac('sha256', secret)
            .update(orderId + "|" + paymentId)
            .digest('hex');

        if (generated_signature !== signature) {
            throw new Error('Payment verification failed');
        }

        // 2. Update Reservation Status
        const stmt = db.prepare(`
            UPDATE reservations 
            SET status = 'PAID' 
            WHERE id = ? AND status = 'PENDING'
        `);

        const result = stmt.run(reservationId);

        if (result.changes === 0) {
            throw new Error('Reservation not found or already processed');
        }

        // 3. Get updated reservation details
        const reservation = db.prepare('SELECT * FROM reservations WHERE id = ?').get(reservationId);
        
        revalidatePath('/dashboard');
        revalidatePath('/explore');

        return { success: true, data: reservation };

    } catch (error) {
        console.error('Complete Reservation Error:', error);
        return { success: false, error: (error as Error).message || 'Payment verification failed' };
    }
}
