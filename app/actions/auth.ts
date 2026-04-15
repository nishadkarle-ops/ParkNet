'use server';

import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { ActionResponse } from '@/lib/types';

import db from '@/lib/db';
import { hashPassword, comparePassword } from '@/lib/auth-utils';

export async function registerOwner(data: {
  username: string;
  email: string;
  password: string;
}): Promise<ActionResponse> {
  try {
    if (!data.username || !data.email || !data.password) {
      return { success: false, error: 'All fields are required' };
    }

    const existing = db.prepare('SELECT id FROM admins WHERE username = ? OR email = ?').get(data.username, data.email);
    if (existing) {
      return { success: false, error: 'Username or email already exists' };
    }

    const id = 'owner-' + Math.random().toString(36).substr(2, 9);
    const hashedPassword = hashPassword(data.password);

    db.prepare('INSERT INTO admins (id, username, email, password, role) VALUES (?, ?, ?, ?, ?)')
      .run(id, data.username, data.email, hashedPassword, 'OWNER');

    const cookieStore = await cookies();
    cookieStore.set('auth_role', 'owner', { 
        httpOnly: true, 
        path: '/',
        maxAge: 60 * 60 * 24 * 7 
    });
    cookieStore.set('auth_user_id', id, { 
        httpOnly: true, 
        path: '/',
        maxAge: 60 * 60 * 24 * 7 
    });

    revalidatePath('/admin');
    revalidatePath('/admin/owners');

    return { success: true };
  } catch (error) {
    console.error('Registration error:', error);
    return { success: false, error: 'Registration failed' };
  }
}

export async function getAuthUser() {
  const cookieStore = await cookies();
  const role = cookieStore.get('auth_role')?.value;
  const userId = cookieStore.get('auth_user_id')?.value;
  return { role, userId };
}

export async function login(username?: string, password?: string, requiredRole?: 'OWNER' | 'ADMIN'): Promise<ActionResponse> {
  try {
    if (!username || !password) {
      return { success: false, error: 'Username and password are required' };
    }

    const admin = db.prepare('SELECT * FROM admins WHERE username = ?').get(username) as any;

    if (!admin || !comparePassword(password, admin.password)) {
      return { success: false, error: 'Invalid username or password' };
    }

    // Optional role check if logging in from a specific page
    if (requiredRole && admin.role.toUpperCase() !== requiredRole.toUpperCase()) {
       return { success: false, error: `Unauthorized. This portal is for ${requiredRole.toLowerCase()}s only.` };
    }

    const role = admin.role.toLowerCase();
    const cookieStore = await cookies();
    cookieStore.set('auth_role', role, { 
        httpOnly: true, 
        path: '/',
        maxAge: 60 * 60 * 24 * 7 // 1 week
    });
    cookieStore.set('auth_user_id', admin.id, { 
        httpOnly: true, 
        path: '/',
        maxAge: 60 * 60 * 24 * 7 
    });
    
    // Return redirect URL based on role
    if (role === 'owner') {
      return { success: true, redirectTo: '/dashboard' };
    } else {
      return { success: true, redirectTo: '/admin' };
    }
  } catch (error) {
    console.error('Login error:', error);
    return { success: false, error: 'Login failed' };
  }
}

export async function logout() {
  const cookieStore = await cookies();
  cookieStore.delete('auth_role');
  cookieStore.delete('auth_user_id');
  redirect('/login');
}

import { checkVerification, clearVerification } from './otp';
import { normalizePhone } from '@/lib/phone-utils';

export async function updateOwnerPassword(data: {
  oldPassword?: string;
  newPassword?: string;
}): Promise<ActionResponse> {
  try {
    const { userId } = await getAuthUser();
    if (!userId) return { success: false, error: 'Unauthorized' };

    const { oldPassword, newPassword } = data;
    if (!oldPassword || !newPassword) return { success: false, error: 'Old and new passwords are required' };

    const owner = db.prepare('SELECT password FROM admins WHERE id = ?').get(userId) as any;
    if (!owner || !comparePassword(oldPassword, owner.password)) {
      return { success: false, error: 'Incorrect old password' };
    }

    const hashed = hashPassword(newPassword);
    db.prepare('UPDATE admins SET password = ? WHERE id = ?').run(hashed, userId);

    return { success: true };
  } catch (error) {
    console.error('Update Password Error:', error);
    return { success: false, error: 'Failed to update password' };
  }
}

export async function resetOwnerPasswordWithOTP(data: {
  phone: string;
  newPassword?: string;
}): Promise<ActionResponse> {
  try {
    const { phone, newPassword } = data;
    if (!phone || !newPassword) return { success: false, error: 'Phone and new password are required' };

    // Normalize phone
    const normalizedPhone = normalizePhone(phone);

    // Verify OTP session
    const isVerified = await checkVerification(phone);
    if (!isVerified) return { success: false, error: 'Verification required' };

    // Check if owner exists with this phone
    const owner = db.prepare('SELECT id FROM admins WHERE phone = ?').get(normalizedPhone) as any;
    if (!owner) return { success: false, error: 'No owner found with this phone number' };

    const hashed = hashPassword(newPassword);
    db.prepare('UPDATE admins SET password = ? WHERE id = ?').run(hashed, owner.id);

    // Clear verification
    await clearVerification(phone);

    return { success: true };
  } catch (error) {
    console.error('Reset Password Error:', error);
    return { success: false, error: 'Failed to reset password' };
  }
}
