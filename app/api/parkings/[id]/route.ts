import { NextResponse } from 'next/server';
import db from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function GET(
  request: Request,
  props: { params: Promise<{ id: string }> }
) {
  try {
    const params = await props.params;
    const { id } = params;
    
    // Get parking lot details
    const lot = db.prepare('SELECT * FROM parking_lots WHERE id = ?').get(id) as any;

    if (!lot) {
      return NextResponse.json({ error: "Parking not found" }, { status: 404 });
    }

    // Calculate available slots dynamically
    const sessionsResult = db.prepare("SELECT COUNT(*) as count FROM parking_sessions WHERE parkingLotId = ? AND status = 'ACTIVE'").get(id) as any;
    const occupied = sessionsResult ? sessionsResult.count : 0;
    
    const now = new Date().toISOString();
    const reservationsResult = db.prepare(`
        SELECT COUNT(*) as count FROM reservations 
        WHERE parkingLotId = ? 
        AND status = 'PAID' 
        AND endTime > ?
    `).get(id, now) as any;
    const reserved = reservationsResult ? reservationsResult.count : 0;

    const available = Math.max(0, lot.totalSlots - (occupied + reserved));

    const data = {
      id: lot.id,
      name: lot.name,
      location: lot.location,
      totalSlots: lot.totalSlots,
      availableSlots: available,
      pricePerHour: lot.hourlyRate,
      status: available > 0 ? "OPEN" : "FULL"
    };

    return NextResponse.json(data);
  } catch (error) {
    console.error('Error fetching parking lot:', error);
    return NextResponse.json(
      { error: 'Failed to fetch parking lot' },
      { status: 500 }
    );
  }
}
