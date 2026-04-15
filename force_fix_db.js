const Database = require('better-sqlite3');
const path = require('path');
const dbPath = path.join(process.cwd(), 'parking.db');
const db = new Database(dbPath);

console.log('--- Deep Schema Check ---');
const tableInfo = db.prepare("SELECT sql FROM sqlite_master WHERE type='table' AND name='customer_bookings'").get();
if (tableInfo) {
    console.log('SQL:', tableInfo.sql);
} else {
    console.log('Table customer_bookings not found!');
}

console.log('--- Forcing Reconstruction ---');
try {
    db.transaction(() => {
        // 1. Rename
        db.exec("ALTER TABLE customer_bookings RENAME TO customer_bookings_temp_fix");
        
        // 2. Create NEW with PERFECT constraint
        db.exec(`
          CREATE TABLE customer_bookings (
            id TEXT PRIMARY KEY,
            customerId TEXT NOT NULL,
            parkingLotId TEXT NOT NULL,
            parkingLotName TEXT,
            parkingLotLocation TEXT,
            vehiclePlate TEXT NOT NULL,
            entryTime DATETIME NOT NULL,
            exitTime DATETIME,
            fromTime TEXT,
            toTime TEXT,
            duration INTEGER NOT NULL,
            totalCharge REAL NOT NULL,
            advancePayment REAL DEFAULT 0,
            status TEXT NOT NULL DEFAULT 'PENDING' CHECK(status IN ('PENDING', 'BOOKED', 'ACTIVE', 'COMPLETED', 'CANCELLED')),
            paymentStatus TEXT DEFAULT 'PENDING',
            razorpayOrderId TEXT,
            razorpayPaymentId TEXT,
            razorpaySignature TEXT,
            createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY(customerId) REFERENCES customers(id),
            FOREIGN KEY(parkingLotId) REFERENCES parking_lots(id)
          )
        `);
        
        // 3. Simple copy
        const oldColumns = db.prepare("PRAGMA table_info(customer_bookings_temp_fix)").all();
        const newCols = ['id', 'customerId', 'parkingLotId', 'parkingLotName', 'parkingLotLocation', 'vehiclePlate', 'entryTime', 'exitTime', 'fromTime', 'toTime', 'duration', 'totalCharge', 'advancePayment', 'status', 'paymentStatus', 'razorpayOrderId', 'razorpayPaymentId', 'razorpaySignature', 'createdAt'];
        const colNames = oldColumns.map(c => c.name).filter(name => newCols.includes(name));
        const colStr = colNames.join(', ');
        
        db.exec(`
            INSERT INTO customer_bookings (${colStr})
            SELECT ${colStr} FROM customer_bookings_temp_fix
        `);
        
        // 4. Drop temp
        db.exec("DROP TABLE customer_bookings_temp_fix");
    })();
    console.log('Reconstruction successful.');
} catch (e) {
    console.error('Reconstruction failed:', e.message);
}

db.close();
