
const Database = require('better-sqlite3');
const path = require('path');

// Connect to the database
const dbPath = path.join(process.cwd(), 'parking.db');
const db = new Database(dbPath);

console.log(`Connected to database at ${dbPath}`);

// Pune Locations
const PUNE_AREAS = [
    { name: 'Phoenix Market City', location: 'Viman Nagar, Pune', slots: 500, rate: 40 },
    { name: 'Westend Mall', location: 'Aundh, Pune', slots: 300, rate: 30 },
    { name: 'Seasons Mall', location: 'Hadapsar, Pune', slots: 450, rate: 35 },
    { name: 'Pavilion Mall', location: 'SB Road, Pune', slots: 250, rate: 50 },
    { name: 'Amanora Mall', location: 'Hadapsar, Pune', slots: 600, rate: 30 },
    { name: 'Aeromall', location: 'Pune Airport', slots: 800, rate: 100 },
    { name: 'FC Road Public Parking', location: 'FC Road, Pune', slots: 100, rate: 20 },
    { name: 'Laxmi Road Parking', location: 'Laxmi Road, Pune', slots: 80, rate: 20 }
];

const INDIAN_NAMES = ['Aarav', 'Vihaan', 'Aditya', 'Sai', 'Arjun', 'Reyansh', 'Muhammad', 'Avyaan', 'Krishna', 'Ishaan', 'Diya', 'Saanvi', 'Anaya', 'Aadhya', 'Pari', 'Kiara', 'Myra', 'Anvi', 'Amaya', 'Riya'];
const SURNAMES = ['Patil', 'Deshmukh', 'Joshi', 'Kulkarni', 'Sharma', 'Singh', 'Gupta', 'Kumar', 'Verma', 'Mehta', 'Shah', 'Patel'];

function getRandomName() {
    const first = INDIAN_NAMES[Math.floor(Math.random() * INDIAN_NAMES.length)];
    const last = SURNAMES[Math.floor(Math.random() * SURNAMES.length)];
    return `${first} ${last}`;
}

function generatePlateNumber() {
    const state = 'MH';
    const district = ['12', '14', '02', '01', '04'][Math.floor(Math.random() * 5)];
    const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
    const r1 = letters[Math.floor(Math.random() * 26)];
    const r2 = letters[Math.floor(Math.random() * 26)];
    const num = Math.floor(1000 + Math.random() * 9000);
    return `${state}${district}${r1}${r2}${num}`;
}

function seed() {
    try {
        console.log('Checking database tables...');
        const tables = db.prepare("SELECT name FROM sqlite_master WHERE type='table'").all();
        console.log('Tables:', tables.map(t => t.name));

        console.log('Checking parking_lots columns...');
        const columns = db.prepare("PRAGMA table_info(parking_lots)").all();
        console.log('Columns:', columns.map(c => c.name));

        console.log('Clearing existing data...');
        try { db.prepare('DELETE FROM reservations').run(); } catch (e) { console.error('Error clearing reservations:', e.message); }
        try { db.prepare('DELETE FROM parking_sessions').run(); } catch (e) { console.error('Error clearing sessions:', e.message); }
        try { db.prepare('DELETE FROM parking_lots').run(); } catch (e) { console.error('Error clearing lots:', e.message); }
        try { db.prepare('DELETE FROM Owner').run(); } catch (e) { console.warn('Error clearing Owner (might not exist):', e.message); }

        // 2. Create Parking Lots
        console.log('Creating Parking Lots...');
        const lots = [];
        for (const area of PUNE_AREAS) {
            const id = Math.random().toString(36).substring(2, 10);
            const occupied = Math.floor(Math.random() * (area.slots * 0.8)); // 0 to 80% full
            
            // Simplify: Always use hourlyRate fallback.
            // Remove occupiedSlots and updatedAt as they are not in DB table.
            const insertStmt = `INSERT INTO parking_lots (id, name, location, totalSlots, hourlyRate, createdAt) VALUES (?, ?, ?, ?, ?, datetime('now'))`;

            try {
                db.prepare(insertStmt).run(id, area.name, area.location, area.slots, area.rate);
                lots.push({ ...area, id, occupied });
            } catch (e) {
                console.error(`Failed to insert lot ${area.name}:`, e.message);
            }
        }
        
        if (lots.length === 0) {
            console.error("No lots created. Aborting.");
            return;
        }

        // 3. Create Historical Sessions (Completed)
        console.log('Creating Historical Sessions...');
        const now = new Date();
        const oneDay = 24 * 60 * 60 * 1000;
        
        let historyCount = 0;
        // Generate 200 past sessions across lots
        for (let i = 0; i < 200; i++) {
            try {
                const lot = lots[Math.floor(Math.random() * lots.length)];
                const durationHours = 0.5 + Math.random() * 4; // 0.5 to 4.5 hours
                const endTime = new Date(now.getTime() - Math.random() * oneDay * 7); // Last 7 days
                const startTime = new Date(endTime.getTime() - durationHours * 60 * 60 * 1000);
                
                const totalCharge = Math.round(durationHours * lot.rate);
                
                db.prepare(`
                    INSERT INTO parking_sessions (id, parkingLotId, plateNumber, entryTime, exitTime, rateAtEntry, totalCharge, status, paymentStatus, createdAt)
                    VALUES (?, ?, ?, ?, ?, ?, ?, 'COMPLETED', 'PAID', ?)
                `).run(
                    Math.random().toString(36).substring(7),
                    lot.id,
                    generatePlateNumber(),
                    startTime.toISOString(),
                    endTime.toISOString(),
                    lot.rate,
                    totalCharge,
                    endTime.toISOString()
                );
                historyCount++;
            } catch (e) {
                 // console.error('Failed to insert history session:', e.message);
            }
        }
        console.log(`Created ${historyCount} historical sessions.`);

        // 4. Create Active Sessions
        console.log('Creating Active Sessions...');
        for (const lot of lots) {
            // No occupiedSlots column to update in parking_lots
            const sessionsToCreate = Math.min(lot.occupied, 50);
            
            for (let i = 0; i < sessionsToCreate; i++) {
                try {
                const startTime = new Date(now.getTime() - Math.random() * 3 * 60 * 60 * 1000); // Entered in last 3 hours
                
                db.prepare(`
                    INSERT INTO parking_sessions (id, parkingLotId, plateNumber, entryTime, rateAtEntry, status, paymentStatus, createdAt)
                    VALUES (?, ?, ?, ?, ?, 'ACTIVE', 'NA', datetime('now'))
                `).run(
                    Math.random().toString(36).substring(7),
                    lot.id,
                    generatePlateNumber(),
                    startTime.toISOString(),
                    lot.rate
                );
                } catch (e) {
                   console.error('Failed to insert active session:', e.message);
                }
            }
        }

        console.log('Seeding Complete! ParkSOL is ready for demo.');
    } catch (err) {
        console.error("Critical error in seed function:", err);
    }
}

seed();
