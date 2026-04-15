import { NextResponse } from 'next/server';
import db from '@/lib/db';
import { revalidatePath } from 'next/cache';

// Force dynamic to prevent caching
export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { plate_number } = body;

    // 1. Validation
    if (!plate_number) {
      return NextResponse.json(
        { error: 'Missing plate_number' },
        { status: 400 }
      );
    }

    // Wrap in transaction
    const processExit = db.transaction(() => {
      // 2. Find the Active Session in DB
      const session = db.prepare(`
        SELECT * FROM parking_sessions 
        WHERE plateNumber = ? AND status = 'ACTIVE'
      `).get(plate_number) as any;

      if (!session) {
        throw new Error('No active session found for this plate.');
      }

      // 3. Get Parking Lot Details for Buffer/Grace Period
      const lot = db.prepare('SELECT * FROM parking_lots WHERE id = ?').get(session.parkingLotId) as any;
      
      // 4. Calculate charge
      const entryTime = new Date(session.entryTime);
      const exitTime = new Date();
      const durationMs = exitTime.getTime() - entryTime.getTime();
      const durationMinutes = Math.floor(durationMs / 60000); // minutes

      // Rate Logic
      const bufferMinutes = lot ? lot.bufferMinutes : 5;
      const gracePeriod = lot ? lot.gracePeriod : 0;
      
      let chargableMinutes = durationMinutes + bufferMinutes;
      let hours = chargableMinutes / 60;
      let rate = session.rateAtEntry; 
      
      let totalCharge = hours * rate;

      // Grace Period Logic
      if (durationMinutes < gracePeriod) {
        totalCharge = 0;
      }

      const exitTimeStr = exitTime.toISOString();

      // 5. Update session in DB with Optimistic Concurrency Check
      const updateStmt = db.prepare(`
        UPDATE parking_sessions 
        SET exitTime = ?, totalCharge = ?, status = 'COMPLETED'
        WHERE id = ? AND status = 'ACTIVE'
      `);

      const result = updateStmt.run(exitTimeStr, totalCharge, session.id);

      if (result.changes === 0) {
        throw new Error('Session was already completed by another request.');
      }
      
      return {
        plate_number,
        entry_time: session.entryTime,
        exit_time: exitTimeStr,
        duration_minutes: durationMinutes,
        hourly_rate: rate,
        total_charge: parseFloat(totalCharge.toFixed(2)),
        parkingLotId: session.parkingLotId
      };
    });

    const data = processExit();

    // Revalidate dashboard
    revalidatePath('/dashboard');
    revalidatePath(`/dashboard/parking/${data.parkingLotId}`);

    return NextResponse.json({
      success: true,
      data: {
        plate_number: data.plate_number,
        entry_time: data.entry_time,
        exit_time: data.exit_time,
        duration_minutes: data.duration_minutes,
        hourly_rate: data.hourly_rate,
        total_charge: data.total_charge,
      },
    });

  } catch (error) {
    console.error('Exit Error:', error);
    return NextResponse.json(
      { error: (error as Error).message || 'Failed to process exit' },
      { status: 500 }
    );
  }
}
