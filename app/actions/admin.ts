'use server';

import db from '@/lib/db';
import { ActionResponse } from '@/lib/types';
import { hashPassword } from '@/lib/auth-utils';
import { revalidatePath } from 'next/cache';

export async function getDatabaseTables(): Promise<ActionResponse<string[]>> {
  try {
    const tables = db.prepare("SELECT name FROM sqlite_master WHERE (type='table' OR type='view') AND name NOT LIKE 'sqlite_%'").all() as { name: string }[];
    return { success: true, data: tables.map(t => t.name) };
  } catch (error) {
    console.error('Error fetching tables:', error);
    return { success: false, error: 'Failed to fetch table list' };
  }
}

export async function getTableData(tableName: string): Promise<ActionResponse<{ columns: string[], rows: any[] }>> {
  try {
    // Validate table name to prevent injection even though it's internal
    const tables = db.prepare("SELECT name FROM sqlite_master WHERE (type='table' OR type='view') AND name = ?").get(tableName);
    if (!tables) return { success: false, error: 'Table not found' };

    const rows = db.prepare(`SELECT * FROM ${tableName} LIMIT 1000`).all() as any[];
    const columns = rows.length > 0 ? Object.keys(rows[0]) : [];

    return { success: true, data: { columns, rows } };
  } catch (error) {
    console.error(`Error fetching data for table ${tableName}:`, error);
    return { success: false, error: `Failed to fetch data for ${tableName}` };
  }
}
export async function getAdminStats(): Promise<ActionResponse<{ 
  totalLots: number; 
  totalSessions: number; 
  totalRevenue: number;
  totalOwners: number;
  totalCustomers: number;
}>> {
  try {
    const lotCount = db.prepare('SELECT COUNT(*) as count FROM parking_lots').get() as any;
    
    // Combine sessions
    const parkingSessionCount = db.prepare('SELECT COUNT(*) as count FROM parking_sessions').get() as any;
    const customerSessionCount = db.prepare('SELECT COUNT(*) as count FROM customer_bookings').get() as any;
    const totalSessions = (parkingSessionCount?.count || 0) + (customerSessionCount?.count || 0);

    // Combine revenue
    const parkingRevenue = db.prepare("SELECT SUM(totalCharge) as sum FROM parking_sessions WHERE status = 'COMPLETED'").get() as any;
    const customerRevenue = db.prepare("SELECT SUM(totalCharge) as sum FROM customer_bookings WHERE status = 'COMPLETED'").get() as any;
    const totalRevenue = (parkingRevenue?.sum || 0) + (customerRevenue?.sum || 0);
    
    const ownerCount = db.prepare("SELECT COUNT(*) as count FROM admins WHERE role = 'OWNER'").get() as any;
    const customerCount = db.prepare('SELECT COUNT(*) as count FROM customers').get() as any;

    return {
      success: true,
      data: {
        totalLots: lotCount?.count || 0,
        totalSessions,
        totalRevenue,
        totalOwners: ownerCount?.count || 0,
        totalCustomers: customerCount?.count || 0
      }
    };
  } catch (error) {
    console.error('Error fetching admin stats:', error);
    return { success: false, error: 'Failed to fetch system statistics' };
  }
}

export async function getOwners(): Promise<ActionResponse<any[]>> {
  try {
    const owners = db.prepare("SELECT id, username, email, phone, address, role, createdAt FROM admins WHERE role = 'OWNER' ORDER BY createdAt DESC").all();
    return { success: true, data: owners };
  } catch (error) {
    console.error('Error fetching owners:', error);
    return { success: false, error: 'Failed to fetch owner list' };
  }
}

export async function getCustomers(): Promise<ActionResponse<any[]>> {
  try {
    const customers = db.prepare('SELECT id, name, email, phone, address, createdAt FROM customers ORDER BY createdAt DESC').all();
    return { success: true, data: customers };
  } catch (error) {
    console.error('Error fetching customers:', error);
    return { success: false, error: 'Failed to fetch customer list' };
  }
}

export async function getBookings(): Promise<ActionResponse<any[]>> {
  try {
    const bookings = db.prepare(`
      SELECT 
        id, 
        customerId, 
        parkingLotName, 
        vehiclePlate, 
        status, 
        totalCharge, 
        entryTime, 
        createdAt,
        'PORTAL' as type
      FROM customer_bookings
      UNION ALL
      SELECT 
        id, 
        parkingLotId as customerId, 
        location as parkingLotName, 
        plateNumber as vehiclePlate, 
        status, 
        totalCharge, 
        entryTime, 
        createdAt,
        'WALK-IN' as type
      FROM parking_sessions
      ORDER BY createdAt DESC
    `).all();
    return { success: true, data: bookings };
  } catch (error) {
    console.error('Error fetching bookings:', error);
    return { success: false, error: 'Failed to fetch global bookings' };
  }
}

export async function deleteCustomer(id: string): Promise<ActionResponse> {
  try {
    db.prepare('DELETE FROM customer_bookings WHERE customerId = ?').run(id);
    db.prepare('DELETE FROM customers WHERE id = ?').run(id);
    
    revalidatePath('/admin');
    revalidatePath('/admin/users');
    
    return { success: true, message: 'Customer removed' };
  } catch (error) {
    console.error('Error deleting customer:', error);
    return { success: false, error: 'Failed to remove customer' };
  }
}

export async function addOwner(data: any): Promise<ActionResponse> {
  try {
    const id = 'owner-' + Math.random().toString(36).substr(2, 9);
    const hashedPassword = hashPassword(data.password);
    
    db.prepare('INSERT INTO admins (id, username, email, password, phone, address, role) VALUES (?, ?, ?, ?, ?, ?, ?)')
      .run(id, data.username, data.email, hashedPassword, data.phone || null, data.address || null, 'OWNER');
    
    revalidatePath('/admin');
    revalidatePath('/admin/owners');
    
    return { success: true, message: 'Owner account created successfully' };
  } catch (error) {
    console.error('Error adding owner:', error);
    return { success: false, error: 'Failed to create owner account' };
  }
}

export async function cancelSession(id: string, type: 'PORTAL' | 'WALK-IN'): Promise<ActionResponse> {
  try {
    if (type === 'PORTAL') {
      db.prepare("UPDATE customer_bookings SET status = 'CANCELLED' WHERE id = ?").run(id);
    } else {
      db.prepare("UPDATE parking_sessions SET status = 'CANCELLED' WHERE id = ?").run(id);
    }
    
    revalidatePath('/admin');
    revalidatePath('/admin/bookings');
    
    return { success: true, message: 'Session cancelled successfully' };
  } catch (error) {
    console.error('Error cancelling session:', error);
    return { success: false, error: 'Failed to cancel session' };
  }
}

export async function deleteOwner(ownerId: string): Promise<ActionResponse> {
  try {
    // Check if owner has lots
    const lots = db.prepare('SELECT id FROM parking_lots WHERE ownerId = ?').all(ownerId);
    if (lots.length > 0) {
      return { success: false, error: 'Cannot delete owner because they still have active parking assets.' };
    }
    
    db.prepare("DELETE FROM admins WHERE id = ? AND role = 'OWNER'").run(ownerId);
    
    revalidatePath('/admin');
    revalidatePath('/admin/owners');
    
    return { success: true, message: 'Owner removed' };
  } catch (error) {
    console.error('Error deleting owner:', error);
    return { success: false, error: 'Failed to remove owner' };
  }
}

export async function getAdminAnalytics(): Promise<ActionResponse<any>> {
  try {
    // 1. Bookings & Revenue per Owner
    const ownerPerformance = db.prepare(`
      SELECT 
        a.username as ownerName,
        SUM(COALESCE(s.totalBookings, 0) + COALESCE(c.totalBookings, 0)) as totalBookings,
        SUM(COALESCE(s.totalRevenue, 0) + COALESCE(c.totalRevenue, 0)) as totalRevenue
      FROM admins a
      LEFT JOIN parking_lots p ON a.id = p.ownerId
      LEFT JOIN (
        SELECT parkingLotId, COUNT(id) as totalBookings, SUM(CASE WHEN status = 'COMPLETED' THEN totalCharge ELSE 0 END) as totalRevenue
        FROM parking_sessions
        GROUP BY parkingLotId
      ) s ON p.id = s.parkingLotId
      LEFT JOIN (
        SELECT parkingLotName, COUNT(id) as totalBookings, SUM(CASE WHEN status = 'COMPLETED' THEN totalCharge ELSE 0 END) as totalRevenue
        FROM customer_bookings
        GROUP BY parkingLotName
      ) c ON p.name = c.parkingLotName
      WHERE a.role = 'OWNER'
      GROUP BY a.id
    `).all();

    // 2. Most Used Parking Areas
    const areaUsage = db.prepare(`
      SELECT 
        parkingLotName as parkingArea,
        COUNT(id) as usageCount
      FROM customer_bookings
      GROUP BY parkingLotName
      UNION ALL
      SELECT 
        location as parkingArea,
        COUNT(id) as usageCount
      FROM parking_sessions
      WHERE location IS NOT NULL AND location != ''
      GROUP BY location
      ORDER BY usageCount DESC
      LIMIT 10
    `).all();

    // 3. Peak Booking Hours (Heatmap data)
    const peakHours = db.prepare(`
      SELECT 
        strftime('%H', entryTime) as hour,
        COUNT(id) as count
      FROM (
        SELECT entryTime, id FROM customer_bookings
        UNION ALL
        SELECT entryTime, id FROM parking_sessions
      )
      GROUP BY hour
      ORDER BY hour ASC
    `).all();

    // 4. Global Occupancy vs Capacity
    const capacity = db.prepare('SELECT SUM(totalSlots) as total FROM parking_lots').get() as any;
    const occupied1 = db.prepare("SELECT COUNT(*) as count FROM parking_sessions WHERE status = 'ACTIVE' OR status = 'BOOKED'").get() as any;
    const occupied2 = db.prepare("SELECT COUNT(*) as count FROM customer_bookings WHERE status = 'ACTIVE' OR status = 'BOOKED'").get() as any;

    return {
      success: true,
      data: {
        ownerPerformance,
        areaUsage,
        peakHours,
        occupancy: {
          total: capacity?.total || 0,
          current: (occupied1?.count || 0) + (occupied2?.count || 0)
        }
      }
    };
  } catch (error) {
    console.error('Error fetching admin analytics:', error);
    return { success: false, error: 'Failed to aggregate analytics data' };
  }
}
