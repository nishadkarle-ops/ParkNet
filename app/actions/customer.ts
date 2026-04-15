'use server';

import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import db from '@/lib/db';
import { ActionResponse, Customer } from '@/lib/types';
import { hashPassword, comparePassword } from '@/lib/auth-utils';

export async function registerCustomer(data: {
  name: string;
  phone: string;
  email: string;
  password?: string;
  address?: string;
}): Promise<ActionResponse<Customer>> {
  try {
    // Basic validation
    if (!data.name || !data.phone || !data.email || !data.password) {
      return { success: false, error: 'Name, phone, email, and password are required' };
    }

    // Check if email already exists
    const existing = db.prepare('SELECT id FROM customers WHERE email = ?').get(data.email);
    if (existing) {
      return { success: false, error: 'Email already registered' };
    }

    const id = Math.random().toString(36).substr(2, 9);
    
    const stmt = db.prepare(`
        INSERT INTO customers (id, name, phone, email, password, address)
        VALUES (?, ?, ?, ?, ?, ?)
    `);

    const hashedPassword = hashPassword(data.password);
    stmt.run(id, data.name, data.phone, data.email, hashedPassword, data.address || null);

    const customer = db.prepare('SELECT * FROM customers WHERE id = ?').get(id) as Customer;

    // Set cookie
    const cookieStore = await cookies();
    cookieStore.set('customer_id', id, { 
        httpOnly: true, 
        path: '/',
        maxAge: 60 * 60 * 24 * 30 // 30 days
    });

    revalidatePath('/admin');
    revalidatePath('/admin/users');

    return { success: true, data: customer };
  } catch (error) {
    console.error('Registration Error:', error);
    return { success: false, error: 'Registration failed' };
  }
}

export async function loginCustomer(email: string, password?: string): Promise<ActionResponse<Customer>> {
  try {
    if (!email || !password) {
      return { success: false, error: 'Email and password are required' };
    }

    const customer = db.prepare('SELECT * FROM customers WHERE email = ?').get(email) as any;
    
    if (!customer || !comparePassword(password, customer.password)) {
      return { success: false, error: 'Invalid email or password.' };
    }

    // Set cookie
    const cookieStore = await cookies();
    cookieStore.set('customer_id', customer.id, { 
        httpOnly: true, 
        path: '/',
        maxAge: 60 * 60 * 24 * 30 // 30 days
    });

    return { success: true, data: customer };
  } catch (error) {
    console.error('Login Error:', error);
    return { success: false, error: 'Login failed' };
  }
}

export async function logoutCustomer() {
  const cookieStore = await cookies();
  cookieStore.delete('customer_id');
  redirect('/customer/login');
}

export async function getCustomerProfile(): Promise<ActionResponse<Customer>> {
  try {
    const cookieStore = await cookies();
    const customerId = cookieStore.get('customer_id')?.value;

    if (!customerId) {
      return { success: false, error: 'Not authenticated' };
    }

    const customer = db.prepare('SELECT * FROM customers WHERE id = ?').get(customerId) as Customer;
    
    if (!customer) {
      return { success: false, error: 'Customer not found' };
    }

    return { success: true, data: customer };
  } catch (error) {
    console.error('Profile Fetch Error:', error);
    return { success: false, error: 'Failed to fetch profile' };
  }
}

export async function uploadProfilePicture(base64Image: string): Promise<ActionResponse> {
  try {
    const cookieStore = await cookies();
    const customerId = cookieStore.get('customer_id')?.value;

    if (!customerId) {
        return { success: false, error: 'Not authenticated' };
    }

    const stmt = db.prepare('UPDATE customers SET profilePicture = ? WHERE id = ?');
    stmt.run(base64Image, customerId);

    return { success: true };
  } catch (error) {
    console.error('Upload Error:', error);
    return { success: false, error: 'Failed to upload profile picture' };
  }
}
