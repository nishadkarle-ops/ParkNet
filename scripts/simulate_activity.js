
const Database = require('better-sqlite3');
const path = require('path');

// Connect to the database
const dbPath = path.join(process.cwd(), 'parking.db');
const db = new Database(dbPath);

console.log(`Connected to database at ${dbPath}`);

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

function simulate() {
    console.log('Starting simulation... Press Ctrl+C to stop.');

    setInterval(() => {
        const action = Math.random() > 0.5 ? 'ENTRY' : 'EXIT';
        const lots = db.prepare('SELECT * FROM parking_lots').all();
        
        if (lots.length === 0) {
            console.log('No parking lots found. Run seed script first.');
            return;
        }

        const lot = lots[Math.floor(Math.random() * lots.length)];

        if (action === 'ENTRY') {
            if (lot.occupiedSlots < lot.totalSlots) {
                const plate = generatePlateNumber();
                
                db.prepare(`
                    INSERT INTO parking_sessions (id, parkingLotId, plateNumber, entryTime, rateAtEntry, status, paymentStatus, createdAt)
                    VALUES (?, ?, ?, datetime('now'), ?, 'ACTIVE', 'NA', datetime('now'))
                `).run(
                    Math.random().toString(36).substring(7),
                    lot.id,
                    plate,
                    lot.hourlyRate
                );

                // db.prepare('UPDATE parking_lots SET occupiedSlots = occupiedSlots + 1 WHERE id = ?').run(lot.id); // Not in DB
                console.log(`[ENTRY] ${plate} entered ${lot.name}.`);
            }
        } else {
            // EXIT
            const session = db.prepare(`
                SELECT * FROM parking_sessions 
                WHERE parkingLotId = ? AND status = 'ACTIVE' 
                ORDER BY entryTime ASC 
                LIMIT 1
            `).get(lot.id);

            if (session) {
                const now = new Date();
                const entry = new Date(session.entryTime);
                const durationHours = (now - entry) / (1000 * 60 * 60);
                const charge = Math.max(10, Math.round(durationHours * session.rateAtEntry));

                db.prepare(`
                    UPDATE parking_sessions 
                    SET exitTime = datetime('now'), status = 'COMPLETED', totalCharge = ?, paymentStatus = 'PAID'
                    WHERE id = ?
                `).run(charge, session.id);

                // db.prepare('UPDATE parking_lots SET occupiedSlots = occupiedSlots - 1 WHERE id = ?').run(lot.id); // Not in DB
                console.log(`[EXIT] ${session.plateNumber} left ${lot.name}. Charge: ₹${charge}.`);
            }
        }

    }, 3000); // Action every 3 seconds
}

simulate();
