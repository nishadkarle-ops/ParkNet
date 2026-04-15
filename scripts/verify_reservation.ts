
import Database from 'better-sqlite3';
import path from 'path';

const dbPath = path.join(process.cwd(), 'parking.db');
const db = new Database(dbPath);

async function run() {
    console.log('--- Starting Reservation Verification ---');
    
    // 1. Setup Test Data
    const lotId = 'TEST-LOT-001';
    const plate = 'TEST-RES-01';
    
    // Clean up
    db.prepare("DELETE FROM reservations WHERE plateNumber = ?").run(plate);
    db.prepare("DELETE FROM parking_sessions WHERE plateNumber = ?").run(plate);
    db.prepare("DELETE FROM parking_lots WHERE id = ?").run(lotId);
    
    // Create Lot
    db.prepare(`
        INSERT INTO parking_lots (id, name, location, totalSlots, hourlyRate, reservationPrice)
        VALUES (?, 'Test Lot', 'Test Loc', 10, 20, 25)
    `).run(lotId);
    
    console.log('✅ Test Lot Created');

    // 2. Create Reservation
    // We can't easily call the Next.js Server Action from here because of context.
    // So we will replicate the DB logic to verify the *schema* and *integrity*.
    
    const startTime = new Date();
    startTime.setMinutes(startTime.getMinutes() + 10); // 10 mins from now
    const endTime = new Date(startTime.getTime() + 60*60*1000);
    
    db.prepare(`
        INSERT INTO reservations (id, parkingLotId, plateNumber, startTime, endTime, price, status)
        VALUES (?, ?, ?, ?, ?, ?, 'PAID')
    `).run('RES-001', lotId, plate, startTime.toISOString(), endTime.toISOString(), 25);
    
    console.log('✅ Reservation Created via DB');

    // 3. Verify Availability
    // API logic: active sessions + active reservations
    const now = new Date().toISOString();
    
    const activeSessions = db.prepare("SELECT COUNT(*) as count FROM parking_sessions WHERE parkingLotId = ? AND status = 'ACTIVE'").get(lotId) as any;
    const activeReservations = db.prepare(`
        SELECT COUNT(*) as count FROM reservations 
        WHERE parkingLotId = ? 
        AND status = 'PAID' 
        AND endTime > ?
    `).get(lotId, now) as any;
    
    const totalOccupied = activeSessions.count + activeReservations.count;
    const available = 10 - totalOccupied;
    
    console.log(`Availability: ${available}/10 (Expected 9)`);
    if (available !== 9) throw new Error('Availability calculation wrong');
    
    // 4. Simulate Camera Entry
    // Logic: Check reservation, mark used, create session.
    
    const reservation = db.prepare(`
          SELECT * FROM reservations 
          WHERE plateNumber = ? 
          AND parkingLotId = ?
          AND status = 'PAID'
          AND endTime > ?
      `).get(plate, lotId, now) as any;

    if (reservation) {
        console.log('✅ Found valid reservation');
        db.prepare("UPDATE reservations SET status = 'USED' WHERE id = ?").run(reservation.id);
        
        db.prepare(`
            INSERT INTO parking_sessions (
              id, parkingLotId, plateNumber, status, rateAtEntry, entryTime, note
            ) VALUES (?, ?, ?, 'ACTIVE', ?, ?, ?)
        `).run('SESS-001', lotId, plate, 20, new Date().toISOString(), `Reserved ${reservation.id}`);
        
        console.log('✅ Entry allowed, Reservation marked USED');
    } else {
        throw new Error('Reservation not found during entry');
    }
    
    // 5. Verify Availability Again
    // Now reservation is USED (not PAID), so it shouldn't count.
    // But Session is ACTIVE, so it should count.
    // Total should still be 9.
    
    const activeSessions2 = db.prepare("SELECT COUNT(*) as count FROM parking_sessions WHERE parkingLotId = ? AND status = 'ACTIVE'").get(lotId) as any;
    const activeReservations2 = db.prepare(`
        SELECT COUNT(*) as count FROM reservations 
        WHERE parkingLotId = ? 
        AND status = 'PAID' 
        AND endTime > ?
    `).get(lotId, now) as any;
    
    const totalOccupied2 = activeSessions2.count + activeReservations2.count;
     console.log(`Availability Post-Entry: ${10 - totalOccupied2}/10 (Expected 9)`);
    
    if ((10-totalOccupied2) !== 9) throw new Error('Availability wrong after entry');

    console.log('--- Verification Complete: SUCCESS ---');
    
    // Cleanup
    db.prepare("DELETE FROM reservations WHERE plateNumber = ?").run(plate);
    db.prepare("DELETE FROM parking_sessions WHERE plateNumber = ?").run(plate);
    db.prepare("DELETE FROM parking_lots WHERE id = ?").run(lotId);
}

run().catch(console.error);
