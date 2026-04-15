'use server';

import { revalidatePath } from 'next/cache';
import db from '@/lib/db';
import { ParkingLot, ParkingSession, ActionResponse } from '@/lib/types';

import { getAuthUser } from './auth';

// ... helpers (mapLot, mapSession) ...
const mapLot = (row: any): ParkingLot => ({
  id: row.id,
  name: row.name,
  location: row.location,
  parkingArea: row.parkingArea,
  totalSlots: row.totalSlots,
  carSlots: row.carSlots || 0,
  bikeSlots: row.bikeSlots || 0,
  occupiedSlots: row.occupiedSlots || 0,
  hourlyRate: row.hourlyRate,
  carRate: row.carRate || 0,
  bikeRate: row.bikeRate || 0,
  bufferMinutes: row.bufferMinutes,
  gracePeriod: row.gracePeriod,
  ownerId: row.ownerId,
  sessions: []
});

// ... mapSession remains the same ...
const mapSession = (row: any): ParkingSession => {
  // Ensure entryTime is ISO format with UTC indicator for client-side parsing
  let entryTime = row.entryTime;
  if (entryTime && !entryTime.includes('T') && !entryTime.includes('Z')) {
    entryTime = entryTime.replace(' ', 'T') + 'Z';
  }
  
  let exitTime = row.exitTime;
  if (exitTime && !exitTime.includes('T') && !exitTime.includes('Z')) {
    exitTime = exitTime.replace(' ', 'T') + 'Z';
  }

  return {
    id: row.id,
    parkingLotId: row.parkingLotId,
    plateNumber: row.plateNumber,
    vehicleType: row.vehicleType || 'CAR',
    entryTime: entryTime, 
    exitTime: exitTime,
    rateAtEntry: row.rateAtEntry,
    totalCharge: row.totalCharge,
    status: row.status as any,
    paymentStatus: row.paymentStatus || null,
    razorpayPaymentId: row.razorpayPaymentId || null,
    note: row.note,
    customerName: row.customerName || null,
    customerPhone: row.customerPhone || null,
    customerEmail: row.customerEmail || null,
    customerAddress: row.customerAddress || null,
    location: row.location || null
  };
};

// -- Part 1: Operational View Data Fetching --
export async function getDashboardData(): Promise<ActionResponse<{ 
  lots: ParkingLot[], 
  allActiveSessions: ParkingSession[],
  allHistorySessions: ParkingSession[]
}>> {
  try {
    const { userId, role } = await getAuthUser();
    if (!userId) return { success: false, error: 'Unauthorized' };

    let lotsQuery = 'SELECT * FROM parking_lots WHERE isDeleted = 0';
    let params: any[] = [];
    
    if (role !== 'admin') {
      lotsQuery += ' AND ownerId = ?';
      params.push(userId);
    }
    
    const lots = db.prepare(lotsQuery).all(...params).map(mapLot);
    const lotIds = lots.map(l => l.id);

    if (lotIds.length === 0 && role !== 'admin') {
      return { success: true, data: { lots: [], allActiveSessions: [], allHistorySessions: [] } };
    }

    // Get all active sessions for these lots
    let activeSessionsQuery = "SELECT * FROM parking_sessions WHERE status = 'ACTIVE'";
    let activeParams: any[] = [];
    
    if (role !== 'admin') {
       activeSessionsQuery += ` AND parkingLotId IN (${lotIds.map(() => '?').join(',')})`;
       activeParams = [...lotIds];
    }
    
    activeSessionsQuery += ' ORDER BY entryTime DESC';
    
    const activeSessions = db.prepare(activeSessionsQuery).all(...activeParams).map(row => ({
      ...mapSession(row),
      parkingLotName: (row as any).location 
    })) as ParkingSession[];

    // Get latest completed sessions (Filtered by owner lots)
    let historyQuery = "SELECT * FROM parking_sessions WHERE status = 'COMPLETED'";
    let historyParams: any[] = [];
    
    if (role !== 'admin') {
       historyQuery += ` AND parkingLotId IN (${lotIds.map(() => '?').join(',')})`;
       historyParams = [...lotIds];
    }
    
    historyQuery += ' ORDER BY exitTime DESC LIMIT 20';
    
    const historySessions = db.prepare(historyQuery).all(...historyParams).map(row => ({
      ...mapSession(row),
      parkingLotName: (row as any).location
    })) as ParkingSession[];

    // Get active session-based reservations for count
    let resQuery = "SELECT * FROM reservations WHERE status = 'PAID' AND endTime > ?";
    let resParams: any[] = [new Date().toISOString()];
    
    if (role !== 'admin') {
       resQuery += ` AND parkingLotId IN (${lotIds.map(() => '?').join(',')})`;
       resParams.push(...lotIds);
    }
    
    const activeReservations = db.prepare(resQuery).all(...resParams) as any[];

    // Attach sessions to each lot and calculate split occupancy
    const parkingLotsWithSessions: ParkingLot[] = lots.map(lot => {
      const lotSessions = activeSessions.filter(s => s.parkingLotId === lot.id);
      const lotRes = activeReservations.filter(r => r.parkingLotId === lot.id);
      
      const carOccupied = lotSessions.filter(s => s.vehicleType === 'CAR' || !s.vehicleType).length;
      const bikeOccupied = lotSessions.filter(s => s.vehicleType === 'BIKE').length;

      return {
        ...lot,
        occupiedSlots: lotSessions.length + lotRes.length,
        carOccupied,
        bikeOccupied,
        sessions: lotSessions
      };
    });

    return { 
      success: true, 
      data: { 
        lots: parkingLotsWithSessions, 
        allActiveSessions: activeSessions,
        allHistorySessions: historySessions
      } 
    };
  } catch (error) {
    console.error('Error fetching dashboard data:', error);
    return { success: false, error: 'Failed to fetch dashboard data' };
  }
}

// -- Part 2: Analyst View Data --
export async function getAnalyticsData(parkingLotId: string): Promise<ActionResponse<ParkingSession[]>> {
  try {
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
    const dateStr = sevenDaysAgo.toISOString();

    const sessions = db.prepare(`
      SELECT * FROM parking_sessions 
      WHERE parkingLotId = ? 
      AND status = 'COMPLETED' 
      AND exitTime >= ?
      ORDER BY exitTime ASC
    `).all(parkingLotId, dateStr).map(mapSession);

    return { success: true, data: sessions };
  } catch (error) {
    console.error('Error fetching analytics:', error);
    return { success: false, error: 'Failed to fetch analytics' };
  }
}

export async function getGlobalAnalyticsData(): Promise<ActionResponse<ParkingSession[]>> {
  try {
    const { userId, role } = await getAuthUser();
    if (!userId) return { success: false, error: 'Unauthorized' };

    let lotsQuery = 'SELECT id FROM parking_lots WHERE isDeleted = 0';
    let params: any[] = [];
    if (role !== 'admin') {
      lotsQuery += ' AND ownerId = ?';
      params.push(userId);
    }
    const lots = db.prepare(lotsQuery).all(...params) as {id: string}[];
    const lotIds = lots.map(l => l.id);

    if (lotIds.length === 0) return { success: true, data: [] };

    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
    const dateStr = sevenDaysAgo.toISOString();

    const sessionsQuery = `
      SELECT * FROM parking_sessions 
      WHERE parkingLotId IN (${lotIds.map(() => '?').join(',')}) 
      AND (status = 'COMPLETED' AND exitTime >= ? OR status = 'ACTIVE')
      ORDER BY entryTime ASC
    `;
    const sessions = db.prepare(sessionsQuery).all(...lotIds, dateStr).map(mapSession);

    return { success: true, data: sessions };
  } catch (error) {
    console.error('Error fetching global analytics:', error);
    return { success: false, error: 'Failed to fetch global analytics' };
  }
}

export async function getParkingHistory(parkingLotId: string): Promise<ActionResponse<ParkingSession[]>> {
  try {
    const sessions = db.prepare(`
      SELECT * FROM parking_sessions 
      WHERE parkingLotId = ? 
      AND status = 'COMPLETED'
      ORDER BY exitTime DESC
    `).all(parkingLotId).map(mapSession);

    return { success: true, data: sessions };
  } catch (error) {
    return { success: false, error: 'Failed to fetch history' };
  }
}
