'use server';

import db from '@/lib/db';
import { ActionResponse } from '@/lib/types';

export async function getAdvancedAnalytics(): Promise<ActionResponse<any>> {
  try {
    // 1. Booking Analytics
    const totalBookingsResult = db.prepare(`
      SELECT 
        COUNT(id) as total,
        SUM(CASE WHEN date('now') = date(createdAt) THEN 1 ELSE 0 END) as daily,
        SUM(CASE WHEN createdAt >= date('now', '-7 days') THEN 1 ELSE 0 END) as weekly,
        SUM(CASE WHEN createdAt >= date('now', '-30 days') THEN 1 ELSE 0 END) as monthly
      FROM (
        SELECT id, createdAt FROM customer_bookings
        UNION ALL
        SELECT id, createdAt FROM parking_sessions
      )
    `).get() as any;

    const bookingStatusResult = db.prepare(`
      SELECT status, COUNT(id) as count
      FROM (
        SELECT id, status FROM customer_bookings
        UNION ALL
        SELECT id, status FROM parking_sessions
      )
      GROUP BY status
    `).all() as any[];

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
      ORDER BY count DESC
      LIMIT 5
    `).all();

    const bookingTrends = db.prepare(`
        SELECT date(createdAt) as date, COUNT(id) as count
        FROM (
          SELECT id, createdAt FROM customer_bookings
          UNION ALL
          SELECT id, createdAt FROM parking_sessions
        )
        WHERE createdAt >= date('now', '-30 days')
        GROUP BY date
        ORDER BY date ASC
    `).all();

    // 2. Revenue Analytics
    const totalRevenueResult = db.prepare(`
      SELECT 
        SUM(totalCharge) as total,
        SUM(CASE WHEN date('now') = date(createdAt) THEN totalCharge ELSE 0 END) as daily,
        SUM(CASE WHEN createdAt >= date('now', '-30 days') THEN totalCharge ELSE 0 END) as monthly
      FROM (
        SELECT totalCharge, createdAt, status FROM customer_bookings
        UNION ALL
        SELECT totalCharge, createdAt, status FROM parking_sessions
      )
      WHERE status = 'COMPLETED'
    `).get() as any;

    const failedTransactions = db.prepare(`
      SELECT COUNT(*) as count FROM customer_bookings WHERE paymentStatus = 'FAILED'
    `).get() as any;

    // 3. Parking Usage Analytics
    const spaces = db.prepare('SELECT SUM(totalSlots) as total FROM parking_lots').get() as any;
    
    // Group lots by highest usage
    const mostUsedLots = db.prepare(`
      SELECT 
        p.name as lotName,
        COUNT(s.id) + COUNT(c.id) as usageCount
      FROM parking_lots p
      LEFT JOIN parking_sessions s ON p.id = s.parkingLotId
      LEFT JOIN customer_bookings c ON p.name = c.parkingLotName
      GROUP BY p.id
      ORDER BY usageCount DESC
    `).all();

    // 4. User Analytics (Customers)
    const totalUsers = db.prepare('SELECT COUNT(*) as total FROM customers').get() as any;
    const activeUsers = db.prepare(`
      SELECT COUNT(DISTINCT customerId) as count 
      FROM customer_bookings 
      WHERE createdAt >= date('now', '-30 days')
    `).get() as any;

    // 5. Owner Analytics
    const totalOwners = db.prepare("SELECT COUNT(*) as count FROM admins WHERE role = 'OWNER'").get() as any;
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
      ORDER BY totalRevenue DESC
    `).all();

    // 6. Complaint & Issue Analytics
    const complaintAnalytics = db.prepare(`
      SELECT 
        COUNT(*) as total,
        SUM(CASE WHEN status = 'PENDING' THEN 1 ELSE 0 END) as pending,
        SUM(CASE WHEN status = 'RESOLVED' THEN 1 ELSE 0 END) as resolved
      FROM complaints
    `).get() as any;

    const complaintTypes = db.prepare(`
      SELECT subject, COUNT(id) as count FROM complaints GROUP BY subject ORDER BY count DESC LIMIT 5
    `).all();

    // 7. Real-Time Analytics
    const active1 = db.prepare("SELECT COUNT(*) as count FROM parking_sessions WHERE status = 'ACTIVE' OR status = 'BOOKED'").get() as any;
    const active2 = db.prepare("SELECT COUNT(*) as count FROM customer_bookings WHERE status = 'ACTIVE' OR status = 'BOOKED'").get() as any;
    const liveBookings = (active1?.count || 0) + (active2?.count || 0);

    const availableSlots = (spaces?.total || 0) - liveBookings;

    return {
      success: true,
      data: {
        booking: {
          metrics: {
            total: totalBookingsResult?.total || 0,
            daily: totalBookingsResult?.daily || 0,
            weekly: totalBookingsResult?.weekly || 0,
            monthly: totalBookingsResult?.monthly || 0,
          },
          status: bookingStatusResult,
          peakHours,
          trends: bookingTrends
        },
        revenue: {
          metrics: {
            total: totalRevenueResult?.total || 0,
            daily: totalRevenueResult?.daily || 0,
            monthly: totalRevenueResult?.monthly || 0,
            failedTransactions: failedTransactions?.count || 0
          }
        },
        usage: {
          totalSpaces: spaces?.total || 0,
          mostUsedLots: mostUsedLots.slice(0, 5),
          leastUsedLots: mostUsedLots.reverse().slice(0, 5)
        },
        users: {
          totalRegistered: totalUsers?.total || 0,
          active30Days: activeUsers?.count || 0
        },
        owners: {
          totalOwners: totalOwners?.count || 0,
          performance: ownerPerformance
        },
        complaints: {
          metrics: {
            total: complaintAnalytics?.total || 0,
            pending: complaintAnalytics?.pending || 0,
            resolved: complaintAnalytics?.resolved || 0,
          },
          types: complaintTypes
        },
        realtime: {
          liveBookings,
          availableSlots
        }
      }
    };
  } catch (error) {
    console.error('Advanced Analytics Error:', error);
    return { success: false, error: 'Failed to process advanced analytics' };
  }
}
