import { NextResponse } from 'next/server';
import db from '@/lib/db';
import { revalidatePath } from 'next/cache';

// Force dynamic to prevent caching
export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { plate_number, parking_lot_id } = body;

    // 1. Validation
    if (!plate_number || !parking_lot_id) {
      return NextResponse.json(
        { error: 'Missing plate_number or parking_lot_id' },
        { status: 400 }
      );
    }

    // Wrap in transaction for ACID compliance
    const createSession = db.transaction(() => {
      // 2. Check for existing active session in DB (within transaction)
      const existingSession = db.prepare(`
        SELECT * FROM parking_sessions 
        WHERE plateNumber = ? AND status = 'ACTIVE'
      `).get(plate_number);

      if (existingSession) {
        throw new Error('Car is already parked inside.');
      }

      // 3. Get parking lot from DB
      const lot = db.prepare('SELECT * FROM parking_lots WHERE id = ?').get(parking_lot_id) as any;
      if (!lot) throw new Error('Parking lot not found');

      // 4. Check for Reservation
      const now = new Date().toISOString();
      const reservation = db.prepare(`
          SELECT * FROM reservations 
          WHERE plateNumber = ? 
          AND parkingLotId = ?
          AND status = 'PAID'
          AND endTime > ?
      `).get(plate_number, parking_lot_id, now) as any;

      if (reservation) {
          // Verify time window (e.g. can enter 15 mins before start)
          // For now, assuming if it's PAID and not expired, they can enter.
          
          // Mark reservation as USED
          db.prepare("UPDATE reservations SET status = 'USED' WHERE id = ?").run(reservation.id);
      } else {
          // 5. If NO reservation, check availability
          const activeSessions = db.prepare("SELECT COUNT(*) as count FROM parking_sessions WHERE parkingLotId = ? AND status = 'ACTIVE'").get(parking_lot_id) as any;
          const activeReservations = db.prepare(`
            SELECT COUNT(*) as count FROM reservations 
            WHERE parkingLotId = ? 
            AND status = 'PAID' 
            AND endTime > ?
          `).get(parking_lot_id, now) as any;

          const totalOccupied = activeSessions.count + activeReservations.count;
          if (totalOccupied >= lot.totalSlots) {
             throw new Error('Parking lot is full.');
          }
      }

      // 6. Create session
      const id = Math.random().toString(36).substr(2, 9);
      const entryTime = new Date().toISOString();

      const insertStmt = db.prepare(`
        INSERT INTO parking_sessions (
          id, parkingLotId, plateNumber, status, rateAtEntry, entryTime, note
        ) VALUES (?, ?, ?, 'ACTIVE', ?, ?, ?)
      `);

      // If reservation used, add note
      const note = reservation ? `Reserved (Res ID: ${reservation.id})` : null;
      insertStmt.run(id, parking_lot_id, plate_number, lot.hourlyRate, entryTime, note);
      
      return { id, entryTime, type: reservation ? 'RESERVED_ENTRY' : 'NORMAL_ENTRY' };
    });

    const result = createSession();

    // Revalidate dashboard
    revalidatePath('/dashboard');
    revalidatePath(`/dashboard/parking/${parking_lot_id}`);

    return NextResponse.json({ 
      success: true, 
      type: result.type,
      session: { 
        id: result.id, 
        plateNumber: plate_number, 
        entryTime: result.entryTime 
      } 
    });
    
  } catch (error) {
    console.error('Entry Error:', error);
    return NextResponse.json(
      { error: (error as Error).message || 'Failed to process entry' },
      { status: 500 }
    );
  }
}
