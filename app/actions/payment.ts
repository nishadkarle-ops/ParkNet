'use server';

import { revalidatePath } from 'next/cache';
import db from '@/lib/db';
import { ActionResponse } from '@/lib/types';
import Razorpay from 'razorpay';
import crypto from 'crypto';

// -- Payment Actions --

export async function getUnpaidSession(plateNumber: string): Promise<ActionResponse<any>> {
  try {
    // Clean input
    const plate = plateNumber.replace(/[^A-Za-z0-9]/g, '').toUpperCase();
    
    // Find most recent completed but unpaid session
    // We prioritize COMPLETED sessions with paymentStatus != 'PAID'
    // We explicitly look for paymentStatus = 'PENDING' OR paymentStatus IS NULL (for legacy)
    const session = db.prepare(`
        SELECT ps.*, pl.name as parkingLotName, pl.location
        FROM parking_sessions ps
        JOIN parking_lots pl ON ps.parkingLotId = pl.id
        WHERE ps.plateNumber = ? 
        AND ps.status = 'COMPLETED'
        AND (ps.paymentStatus = 'PENDING' OR ps.paymentStatus IS NULL)
        ORDER BY ps.exitTime DESC
        LIMIT 1
    `).get(plate) as any;

    if (!session) {
        return { success: false, error: 'No unpaid parking sessions found for this vehicle.' };
    }

    if (!session.totalCharge || session.totalCharge <= 0) {
        // Assume free parking or already handled
        return { success: false, error: 'No outstanding charges found.' };
    }

    return { success: true, data: session };

  } catch (error) {
    console.error('Get Unpaid Session Error:', error);
    return { success: false, error: 'Failed to retrieve session details.' };
  }
}

export async function initiatePayment(sessionId: string): Promise<ActionResponse<any>> {
    try {
        const session = db.prepare('SELECT * FROM parking_sessions WHERE id = ?').get(sessionId) as any;
        
        if (!session) {
            return { success: false, error: 'Session not found' };
        }

        if (session.paymentStatus === 'PAID') {
             return { success: false, error: 'Session is already paid' };
        }

        const amountInPaise = Math.round(session.totalCharge * 100);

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
            receipt: `park_${sessionId.substring(0, 10)}`,
            notes: {
                sessionId: sessionId,
                plateNumber: session.plateNumber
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
                // prefill info if we had user details
            }
        };

    } catch (error) {
        console.error('Initiate Payment Error:', error);
        return { success: false, error: (error as Error).message || 'Payment initiation failed' };
    }
}


export async function verifyPayment(
    paymentId: string,
    orderId: string,
    signature: string,
    sessionId: string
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

        // Update Session Status
        const stmt = db.prepare(`
            UPDATE parking_sessions 
            SET paymentStatus = 'PAID', razorpayPaymentId = ?
            WHERE id = ? AND paymentStatus != 'PAID'
        `);

        const result = stmt.run(paymentId, sessionId);

        if (result.changes === 0) {
            throw new Error('Session not found or upgrade failed');
        }

        revalidatePath('/dashboard');
        
        return { success: true };

    } catch (error) {
        console.error('Verify Payment Error:', error);
        return { success: false, error: (error as Error).message };
    }
}
