import { NextResponse } from 'next/server';
import db from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const lots = db.prepare('SELECT * FROM parking_lots').all() as any[];
    const activeSessions = db.prepare("SELECT * FROM parking_sessions WHERE status = 'ACTIVE'").all() as any[];
    
    // Key Change: Fetch all valid reservations
    const now = new Date().toISOString();
    const activeReservations = db.prepare(`
        SELECT * FROM reservations 
        WHERE status = 'PAID' 
        AND endTime > ?
    `).all(now) as any[];

    // Map to the format expected by the frontend
    const data = lots.map(lot => {
      const occupied = activeSessions.filter(s => s.parkingLotId === lot.id).length;
      const reserved = activeReservations.filter(r => r.parkingLotId === lot.id).length;
      
      const available = lot.totalSlots - (occupied + reserved);
      
      return {
        id: lot.id,
        name: lot.name,
        location: lot.location,
        totalSlots: lot.totalSlots,
        availableSlots: Math.max(0, available),
        pricePerHour: lot.hourlyRate,
        reservationPrice: lot.reservationPrice || lot.hourlyRate, // Expose reservation price
        status: available > 0 ? "OPEN" : "FULL"
      };
    });

    return NextResponse.json(data);
  } catch (error) {
    console.error('Error fetching parkings:', error);
    return NextResponse.json(
      { error: 'Failed to fetch parkings' },
      { status: 500 }
    );
  }
}
