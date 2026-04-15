'use server';

import db from '@/lib/db';
import { ActionResponse } from '@/lib/types';

import { normalizePhone } from '@/lib/phone-utils';

/**
 * Generates a 6-digit OTP, saves it to the DB, and "Saves" it (logs it for demo)
 */
export async function sendOTP(phone: string, userType?: 'owner' | 'customer'): Promise<ActionResponse<{ otp: string }>> {
    try {
        if (!phone) return { success: false, error: 'Phone number is required' };
        
        const normalizedPhone = normalizePhone(phone);

        // Identity Verification check
        if (userType) {
            let userExists = false;
            if (userType === 'customer') {
                const row = db.prepare('SELECT id FROM customers WHERE phone = ?').get(normalizedPhone);
                userExists = !!row;
            } else if (userType === 'owner') {
                const row = db.prepare("SELECT id FROM admins WHERE phone = ? AND role = 'OWNER'").get(normalizedPhone);
                userExists = !!row;
            }

            if (!userExists) {
                return { 
                    success: false, 
                    error: `No ${userType} account found with phone number ${phone}` 
                };
            }
        }

        // Generate 6-digit code
        const code = Math.floor(100000 + Math.random() * 900000).toString();
        
        // Expires in 5 minutes
        const expiresAt = new Date(Date.now() + 5 * 60 * 1000).toISOString();

        // Delete any existing codes for this phone to avoid clutter
        db.prepare('DELETE FROM otp_verifications WHERE phone = ?').run(normalizedPhone);

        // Save new code
        db.prepare(`
            INSERT INTO otp_verifications (phone, code, expiresAt)
            VALUES (?, ?, ?)
        `).run(normalizedPhone, code, expiresAt);

        // SIMULATED SMS SENDING
        console.log(`[OTP SIMULATOR] Sent to ${normalizedPhone}: ${code}`);
        
        return { success: true, data: { otp: code } };
    } catch (error: any) {
        console.error('Send OTP Error:', error);
        return { success: false, error: 'Failed to send OTP' };
    }
}

/**
 * Verifies a 6-digit OTP
 */
export async function verifyOTP(phone: string, code: string): Promise<ActionResponse> {
    try {
        if (!phone || !code) return { success: false, error: 'Phone and code are required' };
        
        const normalizedPhone = normalizePhone(phone);

        const row = db.prepare(`
            SELECT * FROM otp_verifications 
            WHERE phone = ? AND code = ? AND expiresAt > datetime('now')
        `).get(normalizedPhone, code) as any;

        if (!row) {
            return { success: false, error: 'Invalid or expired OTP' };
        }

        // Mark as verified
        db.prepare('UPDATE otp_verifications SET isVerified = 1 WHERE id = ?').run(row.id);

        return { success: true };
    } catch (error: any) {
        console.error('Verify OTP Error:', error);
        return { success: false, error: 'Failed to verify OTP' };
    }
}

/**
 * Checks if a phone number is verified (called before password reset)
 */
export async function checkVerification(phone: string): Promise<boolean> {
    try {
        const normalizedPhone = normalizePhone(phone);
        const row = db.prepare(`
            SELECT isVerified FROM otp_verifications 
            WHERE phone = ? AND isVerified = 1 AND expiresAt > datetime('now')
            ORDER BY createdAt DESC LIMIT 1
        `).get(normalizedPhone) as any;

        return !!row;
    } catch (error) {
        return false;
    }
}

/**
 * Clears verification after use
 */
export async function clearVerification(phone: string) {
    const normalizedPhone = normalizePhone(phone);
    db.prepare('DELETE FROM otp_verifications WHERE phone = ?').run(normalizedPhone);
}
