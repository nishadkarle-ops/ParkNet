const Database = require('better-sqlite3');
const path = require('path');
const dbPath = path.join(process.cwd(), 'parking.db');
const db = new Database(dbPath);

console.log('Starting manual migration...');

try {
    const tableInfo = db.prepare("SELECT sql FROM sqlite_master WHERE type='table' AND name='customer_bookings'").get();
    
    if (tableInfo && tableInfo.sql && !tableInfo.sql.toUpperCase().includes("'PENDING'")) {
      console.log('Migrating customer_bookings to add PENDING status...');
      db.transaction(() => {
        db.exec("ALTER TABLE customer_bookings RENAME TO customer_bookings_old");
        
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
        
        const oldColumns = db.prepare("PRAGMA table_info(customer_bookings_old)").all();
        const newCols = ['id', 'customerId', 'parkingLotId', 'parkingLotName', 'parkingLotLocation', 'vehiclePlate', 'entryTime', 'exitTime', 'fromTime', 'toTime', 'duration', 'totalCharge', 'advancePayment', 'status', 'paymentStatus', 'razorpayOrderId', 'razorpayPaymentId', 'razorpaySignature', 'createdAt'];
        const colNames = oldColumns.map(c => c.name).filter(name => newCols.includes(name));

        const colStr = colNames.join(', ');
        db.exec(`
            INSERT INTO customer_bookings (${colStr})
            SELECT ${colStr} FROM customer_bookings_old
        `);
        
        db.exec("DROP TABLE customer_bookings_old");
      })();
      console.log('Manual migration successful.');
    } else {
      console.log('Manual migration not needed (PENDING already exists or table missing).');
    }
} catch (e) {
    console.error('Manual migration failed:', e);
} finally {
    db.close();
}
