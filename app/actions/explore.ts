'use server';

import db from '@/lib/db';
import { ActionResponse, ParkingLot } from '@/lib/types';

// Simplified parking data interface for Explore page
export interface ParkingData extends Partial<ParkingLot> {
  id: string;
  name: string;
  location: string;
  totalSlots: number;
  carSlots: number;
  bikeSlots: number;
  availableCarSlots: number;
  availableBikeSlots: number;
  carRate: number;
  bikeRate: number;
  parkingArea: string;
  status: string;
  latitude: number;
  longitude: number;
}

export async function getAllConfirmParkings(): Promise<ActionResponse<ParkingData[]>> {
  try {
    const lots = db.prepare('SELECT * FROM parking_lots WHERE isDeleted = 0').all() as any[];
    const activeSessions = db.prepare("SELECT * FROM parking_sessions WHERE status = 'ACTIVE'").all() as any[];
    
    // Fetch all paid reservations that are currently active or in the future
    const now = new Date().toISOString();
    const activeReservations = db.prepare(`
        SELECT * FROM reservations 
        WHERE status = 'PAID' 
        AND endTime > ?
    `).all(now) as any[];

    // Map to the format expected by the frontend
    const data: ParkingData[] = lots.map(lot => {
      const occupiedCar = activeSessions.filter(s => s.parkingLotId === lot.id && (s.vehicleType === 'CAR' || !s.vehicleType)).length;
      const occupiedBike = activeSessions.filter(s => s.parkingLotId === lot.id && s.vehicleType === 'BIKE').length;
      
      const availableCar = lot.carSlots - occupiedCar;
      const availableBike = lot.bikeSlots - occupiedBike;
      
      const totalAvailable = Math.max(0, availableCar) + Math.max(0, availableBike);
      
      return {
        id: lot.id,
        name: lot.name,
        location: lot.location,
        totalSlots: lot.totalSlots,
        carSlots: lot.carSlots,
        bikeSlots: lot.bikeSlots,
        availableCarSlots: Math.max(0, availableCar),
        availableBikeSlots: Math.max(0, availableBike),
        carRate: lot.carRate || lot.hourlyRate,
        bikeRate: lot.bikeRate || (lot.hourlyRate * 0.5),
        parkingArea: lot.parkingArea || '',
        status: totalAvailable > 0 ? "OPEN" : "FULL",
        latitude: lot.latitude,
        longitude: lot.longitude
      };
    });

    return { success: true, data };
  } catch (error) {
    console.error('Error fetching parkings:', error);
    return { success: false, error: 'Failed to fetch parkings' };
  }
}
