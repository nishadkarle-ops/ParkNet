import { NextResponse } from 'next/server';
import db from '@/lib/db';
import { revalidatePath } from 'next/cache';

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

    const processDetection = db.transaction(() => {
      // 2. Check for existing active session
      const existingSession = db.prepare(`
        SELECT * FROM parking_sessions 
        WHERE plateNumber = ? AND status = 'ACTIVE'
      `).get(plate_number) as any;

      if (existingSession) {
        // --- EXIT LOGIC ---
        // Verify it belongs to the same parking lot (optional, but good practice)
        // If different lot, it's an anomaly, but we'll assume normal flow for now.
        
        const lot = db.prepare('SELECT * FROM parking_lots WHERE id = ?').get(existingSession.parkingLotId) as any;
        
        const exitTime = new Date();
        const entryTime = new Date(existingSession.entryTime);
        const durationMs = exitTime.getTime() - entryTime.getTime();
        const durationMinutes = Math.floor(durationMs / 60000);

        const bufferMinutes = lot ? lot.bufferMinutes : 5;
        const gracePeriod = lot ? lot.gracePeriod : 0;
        
        let chargableMinutes = durationMinutes + bufferMinutes;
        let hours = chargableMinutes / 60;
        
        let totalCharge = hours * existingSession.rateAtEntry;

        if (durationMinutes < gracePeriod) {
          totalCharge = 0;
        }

        const exitTimeStr = exitTime.toISOString();
        const paymentStatus = totalCharge > 0 ? 'PENDING' : 'PAID';

        // Optimistic Concurrency Update
        const updateStmt = db.prepare(`
          UPDATE parking_sessions 
          SET exitTime = ?, totalCharge = ?, status = 'COMPLETED', paymentStatus = ?
          WHERE id = ? AND status = 'ACTIVE'
        `);

        const result = updateStmt.run(exitTimeStr, totalCharge, paymentStatus, existingSession.id);
        
        if (result.changes === 0) {
           throw new Error('Session collision: Already closed.');
        }

        return { 
          type: 'EXIT', 
          session: { 
             ...existingSession, 
             exitTime: exitTimeStr, 
             totalCharge, 
             status: 'COMPLETED' 
          } 
        };

      } else {
        // --- ENTRY LOGIC ---
        const lot = db.prepare('SELECT * FROM parking_lots WHERE id = ?').get(parking_lot_id) as any;
        
        if (!lot) {
           throw new Error('Parking lot not found');
        }


        // Check for unpaid dues (Debt Check)
        const unpaidSessions = db.prepare(`
          SELECT * FROM parking_sessions 
          WHERE plateNumber = ? 
          AND status = 'COMPLETED' 
          AND (paymentStatus = 'PENDING' OR paymentStatus IS NULL)
          AND totalCharge > 0
          LIMIT 1
        `).get(plate_number);

        if (unpaidSessions) {
           throw new Error('Entry Denied: Vehicle has unpaid dues from previous sessions.');
        }

        // Check occupancy
        const occupancy = db.prepare("SELECT COUNT(*) as count FROM parking_sessions WHERE parkingLotId = ? AND status = 'ACTIVE'").get(parking_lot_id) as any;
        if (occupancy.count >= lot.totalSlots) {
           throw new Error('Parking lot is full');
        }

        // Create New Session
        const id = Math.random().toString(36).substr(2, 9);
        const entryTime = new Date().toISOString();

        const insertStmt = db.prepare(`
          INSERT INTO parking_sessions (
            id, parkingLotId, plateNumber, status, rateAtEntry, entryTime
          ) VALUES (?, ?, ?, 'ACTIVE', ?, ?)
        `);

        insertStmt.run(id, parking_lot_id, plate_number, lot.hourlyRate, entryTime);

        return { 
          type: 'ENTRY', 
          session: { 
            id, 
            plateNumber: plate_number, 
            parkingLotId: parking_lot_id,
            entryTime,
            status: 'ACTIVE' 
          } 
        };
      }
    });

    const result = processDetection();

    // Revalidate
    revalidatePath('/dashboard');
    if (result.type === 'ENTRY') {
        revalidatePath(`/dashboard/parking/${parking_lot_id}`);
    } else {
        revalidatePath(`/dashboard/parking/${result.session.parkingLotId}`);
    }

    return NextResponse.json({ success: true, ...result });

  } catch (error) {
    console.error('Detection Processing Error:', error);
    return NextResponse.json(
      { error: (error as Error).message || 'Failed to process detection' },
      { status: 500 }
    );
  }
}
