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
  redirect('/login');
}
