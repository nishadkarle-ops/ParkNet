'use server';

import db from '@/lib/db';
import { ActionResponse, ParkingLot } from '@/lib/types';
import { getAuthUser } from './auth';

export interface NearbyParking {
    id: string;
    name: string;
    location: string;
    parkingArea?: string;
    carSlots: number;
    bikeSlots: number;
    availableCarSlots: number;
    availableBikeSlots: number;
    carRate: number;
    bikeRate: number;
    latitude: number;
    longitude: number;
    distance: number; // in km
}

export async function getNearbyParkings(userLat: number, userLng: number): Promise<ActionResponse<NearbyParking[]>> {
    try {
        // Fetch all parking lots with their current availability details
        const lots = db.prepare(`
            SELECT 
                l.id, l.name, l.location, l.parkingArea, l.carSlots, l.bikeSlots, l.carRate, l.bikeRate, l.latitude, l.longitude,
                (l.carSlots - (SELECT COUNT(*) FROM parking_sessions s WHERE s.parkingLotId = l.id AND s.status = 'ACTIVE' AND (s.vehicleType = 'CAR' OR s.vehicleType IS NULL))) as availableCarSlots,
                (l.bikeSlots - (SELECT COUNT(*) FROM parking_sessions s WHERE s.parkingLotId = l.id AND s.status = 'ACTIVE' AND s.vehicleType = 'BIKE')) as availableBikeSlots
            FROM parking_lots l
            WHERE l.latitude IS NOT NULL AND l.longitude IS NOT NULL AND l.isDeleted = 0
        `).all() as any[];

        // Calculate distance for each lot using the Haversine formula
        const calculateDistance = (lat1: number, lon1: number, lat2: number, lon2: number) => {
            const R = 6371; // Radius of the Earth in km
            const dLat = (lat2 - lat1) * Math.PI / 180;
            const dLon = (lon2 - lon1) * Math.PI / 180;
            const a = 
                Math.sin(dLat / 2) * Math.sin(dLat / 2) +
                Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * 
                Math.sin(dLon / 2) * Math.sin(dLon / 2);
            const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
            return R * c;
        };

        const nearbyLots = lots.map(lot => ({
            ...lot,
            distance: calculateDistance(userLat, userLng, lot.latitude, lot.longitude)
        }))
        .sort((a, b) => a.distance - b.distance)
        .slice(0, 4); // Return top 4 results

        return { success: true, data: nearbyLots };
    } catch (error) {
        console.error('Get Nearby Parkings Error:', error);
        return { success: false, error: 'Failed to fetch nearby parking locations' };
    }
}

export async function updateLotSettings(id: string, settings: Partial<ParkingLot>): Promise<ActionResponse> {
    try {
        db.prepare(`
            UPDATE parking_lots 
            SET bufferMinutes = ?, gracePeriod = ?, carRate = ?, bikeRate = ?, carSlots = ?, bikeSlots = ?, parkingArea = ?
            WHERE id = ?
        `).run(
            settings.bufferMinutes,
            settings.gracePeriod,
            settings.carRate,
            settings.bikeRate,
            settings.carSlots,
            settings.bikeSlots,
            settings.parkingArea,
            id
        );
        return { success: true };
    } catch (error: any) {
        console.error('Update Lot Settings Error:', error);
        return { success: false, error: error.message || 'Failed to update settings' };
    }
}

export async function addParkingLot(data: any): Promise<ActionResponse> {
    try {
        const { userId } = await getAuthUser();
        if (!userId) return { success: false, error: 'Unauthorized: Please log in' };

        const { name, location, parkingArea, carSlots, bikeSlots, carRate, bikeRate, latitude, longitude } = data;
        const id = Math.random().toString(36).substring(2, 9);
        
        db.prepare(`
            INSERT INTO parking_lots (id, name, location, parkingArea, carSlots, bikeSlots, carRate, bikeRate, totalSlots, hourlyRate, bufferMinutes, gracePeriod, ownerId, latitude, longitude)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `).run(id, name, location, parkingArea, carSlots, bikeSlots, carRate, bikeRate, carSlots + bikeSlots, carRate, 5, 0, userId, latitude, longitude);

        return { success: true, data: { id } };
    } catch (error: any) {
        console.error('Add Parking Lot Error:', error);
        return { success: false, error: error.message || 'Failed to add parking lot' };
    }
}

export async function getParkingLotById(id: string): Promise<ActionResponse<ParkingLot>> {
    try {
        const lot = db.prepare('SELECT * FROM parking_lots WHERE id = ?').get(id) as any;
        if (!lot) return { success: false, error: 'Parking lot not found' };

        const sessions = db.prepare("SELECT * FROM parking_sessions WHERE parkingLotId = ? AND status = 'ACTIVE'").all(id) as any[];
        
        const carOccupied = sessions.filter(s => s.vehicleType === 'CAR' || !s.vehicleType).length;
        const bikeOccupied = sessions.filter(s => s.vehicleType === 'BIKE').length;

        // Note: Using the helper or similar mapping if needed, but keeping it direct for now
        return { 
            success: true, 
            data: {
                ...lot,
                carOccupied,
                bikeOccupied,
                occupiedSlots: sessions.length,
                sessions: sessions.map(s => ({
                    ...s,
                    entryTime: s.entryTime && !s.entryTime.includes('T') ? s.entryTime.replace(' ', 'T') + 'Z' : s.entryTime
                }))
            } 
        };
    } catch (error) {
        console.error('Get Parking Lot Error:', error);
        return { success: false, error: 'Failed to fetch parking lot details' };
    }
}

export async function trashParkingLot(id: string): Promise<ActionResponse> {
    try {
        const { userId } = await getAuthUser();
        if (!userId) return { success: false, error: 'Unauthorized' };

        // Verify ownership
        const lot = db.prepare('SELECT ownerId FROM parking_lots WHERE id = ?').get(id) as any;
        if (!lot) return { success: false, error: 'Parking lot not found' };
        if (lot.ownerId !== userId) return { success: false, error: 'Unauthorized: You do not own this parking lot' };

        const deletedAt = new Date().toISOString();
        db.prepare('UPDATE parking_lots SET isDeleted = 1, deletedAt = ? WHERE id = ?').run(deletedAt, id);

        return { success: true };
    } catch (error: any) {
        console.error('Trash Parking Lot Error:', error);
        return { success: false, error: error.message || 'Failed to archive parking lot' };
    }
}

export async function processManualExit(sessionId: string, reason: string): Promise<ActionResponse> {
    try {
        const session = db.prepare('SELECT * FROM parking_sessions WHERE id = ?').get(sessionId) as any;
        if (!session) return { success: false, error: 'Session not found' };

        const exitTime = new Date().toISOString();
        const entryTime = new Date(session.entryTime);
        const exitTimeObj = new Date(exitTime);
        const durationHrs = Math.max(1, Math.ceil((exitTimeObj.getTime() - entryTime.getTime()) / (1000 * 60 * 60)));
        const totalCharge = durationHrs * session.rateAtEntry;

        db.transaction(() => {
            db.prepare(`
                UPDATE parking_sessions 
                SET status = 'COMPLETED', exitTime = ?, totalCharge = ?, note = ?, paymentStatus = 'PAID'
                WHERE id = ?
            `).run(exitTime, totalCharge, `${session.note || ''} | Manual Exit: ${reason}`, sessionId);

            // Sync with Customer Booking if applicable
            if (session.note && session.note.startsWith('Portal Booking: ')) {
                const bookingId = session.note.split('Portal Booking: ')[1];
                db.prepare(`
                    UPDATE customer_bookings 
                    SET status = 'COMPLETED', exitTime = ?, totalCharge = ?
                    WHERE id = ?
                `).run(exitTime, totalCharge, bookingId);
            }
        })();

        return { success: true };
    } catch (error: any) {
        console.error('Manual Exit Error:', error);
        return { success: false, error: error.message || 'Failed to process manual exit' };
    }
}
