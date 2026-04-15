import Database from 'better-sqlite3';
import path from 'path';
import { hashPassword } from './auth-utils';

// Initialize the database
// In production, you might want to store this in a specific data directory
const dbPath = path.join(process.cwd(), 'parking.db');
const db = new Database(dbPath);

// Enable WAL mode for better concurrency
db.pragma('journal_mode = WAL');

// Initialize tables if they don't exist
const initDb = () => {
  // Parking Lots Table
  db.exec(`
    CREATE TABLE IF NOT EXISTS parking_lots (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      location TEXT NOT NULL,
      parkingArea TEXT,
      totalSlots INTEGER NOT NULL,
      carSlots INTEGER DEFAULT 0,
      bikeSlots INTEGER DEFAULT 0,
      hourlyRate REAL NOT NULL,
      carRate REAL DEFAULT 0,
      bikeRate REAL DEFAULT 0,
      bufferMinutes INTEGER DEFAULT 5,
      gracePeriod INTEGER DEFAULT 0,
      ownerId TEXT,
      latitude REAL,
      longitude REAL,
      isDeleted INTEGER DEFAULT 0,
      deletedAt DATETIME,
      createdAt DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // Trash Parkings View
  db.exec(`
    CREATE VIEW IF NOT EXISTS trash_parkings AS
    SELECT 
      p.id, 
      p.name, 
      p.location, 
      p.parkingArea, 
      p.totalSlots, 
      p.carRate, 
      p.bikeRate, 
      p.deletedAt,
      a.username as ownerName,
      a.email as ownerEmail
    FROM parking_lots p
    JOIN admins a ON p.ownerId = a.id
    WHERE p.isDeleted = 1
  `);

  // Parking Sessions Table
  db.exec(`
    CREATE TABLE IF NOT EXISTS parking_sessions (
      id TEXT PRIMARY KEY,
      parkingLotId TEXT NOT NULL,
      plateNumber TEXT NOT NULL,
      vehicleType TEXT DEFAULT 'CAR' CHECK(vehicleType IN ('CAR', 'BIKE')),
      entryTime DATETIME NOT NULL,
      exitTime DATETIME,
      rateAtEntry REAL NOT NULL,
      totalCharge REAL,
      status TEXT NOT NULL CHECK(status IN ('ACTIVE', 'COMPLETED', 'DISPUTED', 'CANCELLED')),
      note TEXT,
      customerName TEXT,
      customerPhone TEXT,
      customerEmail TEXT,
      customerAddress TEXT,
      createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY(parkingLotId) REFERENCES parking_lots(id)
    )
  `);

  // Reservations Table
  db.exec(`
    CREATE TABLE IF NOT EXISTS reservations (
      id TEXT PRIMARY KEY,
      parkingLotId TEXT NOT NULL,
      plateNumber TEXT NOT NULL,
      startTime DATETIME NOT NULL,
      endTime DATETIME NOT NULL,
      price REAL NOT NULL,
      status TEXT NOT NULL CHECK(status IN ('PENDING', 'PAID', 'USED', 'EXPIRED', 'CANCELLED')),
      createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY(parkingLotId) REFERENCES parking_lots(id)
    )
  `);

  // Customers Table
  db.exec(`
    CREATE TABLE IF NOT EXISTS customers (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      phone TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      password TEXT,
      address TEXT,
      createdAt DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // Admins & Owners Table
  db.exec(`
    CREATE TABLE IF NOT EXISTS admins (
      id TEXT PRIMARY KEY,
      username TEXT NOT NULL UNIQUE,
      email TEXT,
      password TEXT NOT NULL,
      phone TEXT,
      address TEXT,
      role TEXT NOT NULL CHECK(role IN ('OWNER', 'ADMIN')),
      createdAt DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // OTP Verifications Table
  db.exec(`
    CREATE TABLE IF NOT EXISTS otp_verifications (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      phone TEXT NOT NULL,
      code TEXT NOT NULL,
      expiresAt DATETIME NOT NULL,
      isVerified INTEGER DEFAULT 0,
      createdAt DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // Customer Bookings Table
  db.exec(`
    CREATE TABLE IF NOT EXISTS customer_bookings (
      id TEXT PRIMARY KEY,
      customerId TEXT NOT NULL,
      parkingLotId TEXT NOT NULL,
      parkingLotName TEXT,
      parkingLotLocation TEXT,
      vehiclePlate TEXT NOT NULL,
      entryTime DATETIME NOT NULL,
      exitTime DATETIME,
      duration INTEGER NOT NULL,
      totalCharge REAL NOT NULL,
      status TEXT NOT NULL DEFAULT 'PENDING' CHECK(status IN ('PENDING', 'BOOKED', 'ACTIVE', 'COMPLETED', 'CANCELLED')),
      paymentStatus TEXT DEFAULT 'PENDING',
      razorpayPaymentId TEXT,
      createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY(customerId) REFERENCES customers(id),
      FOREIGN KEY(parkingLotId) REFERENCES parking_lots(id)
    )
  `);

  // Complaints Table
  db.exec(`
    CREATE TABLE IF NOT EXISTS complaints (
      id TEXT PRIMARY KEY,
      userId TEXT NOT NULL,
      userType TEXT NOT NULL CHECK(userType IN ('CUSTOMER', 'OWNER')),
      subject TEXT NOT NULL,
      description TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'PENDING' CHECK(status IN ('PENDING', 'RESOLVED')),
      createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
      resolvedAt DATETIME
    )
  `);

  // 5. Migration: Fix status CHECK constraint for customer_bookings (SQLite ALTER TABLE doesn't support this)
  try {
    // Check if we already have the new columns as well
    const columns = db.prepare("PRAGMA table_info(customer_bookings)").all() as any[];
    if (!columns.some(c => c.name === 'parkingLotName')) {
       db.exec(`ALTER TABLE customer_bookings ADD COLUMN parkingLotName TEXT`);
    }
    if (!columns.some(c => c.name === 'parkingLotLocation')) {
       db.exec(`ALTER TABLE customer_bookings ADD COLUMN parkingLotLocation TEXT`);
    }

    const tableInfo = db.prepare("SELECT sql FROM sqlite_master WHERE type='table' AND name='customer_bookings'").get() as any;
    
    if (tableInfo && tableInfo.sql && !tableInfo.sql.toUpperCase().includes("'PENDING'")) {
      console.log('Migrating customer_bookings to add PENDING status...');
      db.transaction(() => {
        // 1. Rename existing table
        db.exec("ALTER TABLE customer_bookings RENAME TO customer_bookings_old");
        
        // 2. Create new table with correct constraint
        db.exec(`
          CREATE TABLE customer_bookings (
            id TEXT PRIMARY KEY,
            customerId TEXT NOT NULL,
            parkingLotId TEXT NOT NULL,
            parkingLotName TEXT,
            parkingLotLocation TEXT,
            vehiclePlate TEXT NOT NULL,
            vehicleType TEXT DEFAULT 'CAR' CHECK(vehicleType IN ('CAR', 'BIKE')),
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
            razorpayPaymentId: TEXT,
            razorpaySignature: TEXT,
            parkingArea: TEXT,
            createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY(customerId) REFERENCES customers(id),
            FOREIGN KEY(parkingLotId) REFERENCES parking_lots(id)
          )
        `);
        
        // 3. Copy data
        const oldColumns = db.prepare("PRAGMA table_info(customer_bookings_old)").all() as any[];
        const newCols = ['id', 'customerId', 'parkingLotId', 'parkingLotName', 'parkingLotLocation', 'vehiclePlate', 'vehicleType', 'entryTime', 'exitTime', 'fromTime', 'toTime', 'duration', 'totalCharge', 'advancePayment', 'status', 'paymentStatus', 'razorpayOrderId', 'razorpayPaymentId', 'razorpaySignature', 'parkingArea', 'createdAt'];
        const colNames = oldColumns.map(c => c.name).filter(name => newCols.includes(name));

        const colStr = colNames.join(', ');
        db.exec(`
            INSERT INTO customer_bookings (${colStr})
            SELECT ${colStr} FROM customer_bookings_old
        `);
        
        // 4. Drop old table
        db.exec("DROP TABLE customer_bookings_old");
      })();
      console.log('customer_bookings migration successful (PENDING status added).');
    }
  } catch (e) {
    console.error('Migration error (status check):', e);
  }

  // Migration: Add payment columns to customer_bookings if not exists
  try {
    const columns = db.prepare("PRAGMA table_info(customer_bookings)").all() as any[];
    if (!columns.some(c => c.name === 'paymentStatus')) {
       db.exec(`ALTER TABLE customer_bookings ADD COLUMN paymentStatus TEXT DEFAULT 'PENDING'`);
    }
    if (!columns.some(c => c.name === 'razorpayPaymentId')) {
       db.exec(`ALTER TABLE customer_bookings ADD COLUMN razorpayPaymentId TEXT`);
    }
  } catch (e) {
    console.error('Migration error (customer_bookings payment):', e);
  }

  // Migration: Add reservationPrice to parking_lots if not exists
  try {
    const columns = db.prepare("PRAGMA table_info(parking_lots)").all() as any[];
    const hasResPrice = columns.some(c => c.name === 'reservationPrice');
    if (!hasResPrice) {
       db.exec(`ALTER TABLE parking_lots ADD COLUMN reservationPrice REAL`);
    }
  } catch (e) {
    console.error('Migration error (reservationPrice):', e);
  }

  // Migration: Add payment columns to parking_sessions if not exists
  try {
    const columns = db.prepare("PRAGMA table_info(parking_sessions)").all() as any[];
    
    // Add paymentStatus
    if (!columns.some(c => c.name === 'paymentStatus')) {
       db.exec(`ALTER TABLE parking_sessions ADD COLUMN paymentStatus TEXT DEFAULT 'NA'`);
    }

    // Add razorpayPaymentId
    if (!columns.some(c => c.name === 'razorpayPaymentId')) {
       db.exec(`ALTER TABLE parking_sessions ADD COLUMN razorpayPaymentId TEXT`);
    }

    // Add location (parking area name)
    if (!columns.some(c => c.name === 'location')) {
       db.exec(`ALTER TABLE parking_sessions ADD COLUMN location TEXT`);
    }

    // Add customer identification columns
    if (!columns.some(c => c.name === 'customerName')) {
       db.exec(`ALTER TABLE parking_sessions ADD COLUMN customerName TEXT`);
    }
    if (!columns.some(c => c.name === 'customerPhone')) {
       db.exec(`ALTER TABLE parking_sessions ADD COLUMN customerPhone TEXT`);
    }
    if (!columns.some(c => c.name === 'customerEmail')) {
       db.exec(`ALTER TABLE parking_sessions ADD COLUMN customerEmail TEXT`);
    }
    if (!columns.some(c => c.name === 'customerAddress')) {
       db.exec(`ALTER TABLE parking_sessions ADD COLUMN customerAddress TEXT`);
    }
  } catch (e) {
    console.error('Migration error (session customer columns):', e);
  }

  // 6. Data Backfill: Populate missing location and customer data for existing records
  try {
    // Backfill location in parking_sessions from parking_lots
    db.exec(`
      UPDATE parking_sessions 
      SET location = (SELECT name FROM parking_lots WHERE parking_lots.id = parking_sessions.parkingLotId)
      WHERE location IS NULL OR location = ''
    `);

    // Backfill customer data for portal bookings in parking_sessions
    db.exec(`
      UPDATE parking_sessions 
      SET 
        customerName = (
          SELECT c.name FROM customers c
          JOIN customer_bookings cb ON cb.customerId = c.id
          WHERE cb.id = substr(parking_sessions.note, 17) -- 'Portal Booking: ' is 16 chars
        ),
        customerPhone = (
          SELECT c.phone FROM customers c
          JOIN customer_bookings cb ON cb.customerId = c.id
          WHERE cb.id = substr(parking_sessions.note, 17)
        ),
        customerEmail = (
          SELECT c.email FROM customers c
          JOIN customer_bookings cb ON cb.customerId = c.id
          WHERE cb.id = substr(parking_sessions.note, 17)
        ),
        customerAddress = (
          SELECT c.address FROM customers c
          JOIN customer_bookings cb ON cb.customerId = c.id
          WHERE cb.id = substr(parking_sessions.note, 17)
        )
      WHERE (customerName IS NULL OR customerName = '') 
      AND note LIKE 'Portal Booking: %'
    `);

    // Backfill customer_bookings missing names/locations
    db.exec(`
      UPDATE customer_bookings
      SET 
        parkingLotName = (SELECT name FROM parking_lots WHERE parking_lots.id = customer_bookings.parkingLotId),
        parkingLotLocation = (SELECT location FROM parking_lots WHERE parking_lots.id = customer_bookings.parkingLotId)
      WHERE (parkingLotName IS NULL OR parkingLotName = '')
    `);
  } catch (e) {
    console.error('Backfill error:', e);
  }

  // Migration: Add profilePicture to customers
  try {
    const columns = db.prepare("PRAGMA table_info(customers)").all() as any[];
    if (!columns.some(c => c.name === 'profilePicture')) {
       db.exec(`ALTER TABLE customers ADD COLUMN profilePicture TEXT`);
    }
    if (!columns.some(c => c.name === 'password')) {
       db.exec(`ALTER TABLE customers ADD COLUMN password TEXT`);
       // Set a default password for existing customers: 'password123'
       const hashed = hashPassword('password123');
       db.exec(`UPDATE customers SET password = '${hashed}' WHERE password IS NULL`);
    }
  } catch (e) {
    console.error('Migration error (customers profilePicture/password):', e);
  }

  // Create default Admin and Owner if not exists
  try {
    const adminExists = db.prepare('SELECT id FROM admins WHERE username = ?').get('admin');
    if (!adminExists) {
        const hashedAdmin = hashPassword('admin123');
        db.prepare('INSERT INTO admins (id, username, email, password, role) VALUES (?, ?, ?, ?, ?)').run('admin-1', 'admin', null, hashedAdmin, 'ADMIN');
    }
    const ownerExists = db.prepare('SELECT id FROM admins WHERE username = ?').get('owner');
    if (!ownerExists) {
        const hashedOwner = hashPassword('owner123');
        db.prepare('INSERT INTO admins (id, username, email, password, role) VALUES (?, ?, ?, ?, ?)').run('owner-1', 'owner', null, hashedOwner, 'OWNER');
    }
  } catch (e) {
    console.error('Admin initialization error:', e);
  }

  // Migration: Add email, phone, and address to admins if not exists
  try {
    const columns = db.prepare("PRAGMA table_info(admins)").all() as any[];
    if (!columns.some(c => c.name === 'email')) {
       db.exec(`ALTER TABLE admins ADD COLUMN email TEXT`);
    }
    if (!columns.some(c => c.name === 'phone')) {
       db.exec(`ALTER TABLE admins ADD COLUMN phone TEXT`);
    }
    if (!columns.some(c => c.name === 'address')) {
       db.exec(`ALTER TABLE admins ADD COLUMN address TEXT`);
    }
  } catch (e) {
    console.error('Migration error (admins email/phone/address):', e);
  }

  // Migration: Add ownerId to parking_lots if not exists
  try {
    const columns = db.prepare("PRAGMA table_info(parking_lots)").all() as any[];
    if (!columns.some(c => c.name === 'ownerId')) {
       db.exec(`ALTER TABLE parking_lots ADD COLUMN ownerId TEXT`);
    }
  } catch (e) {
    console.error('Migration error (parking_lots ownerId):', e);
  }

  // Migration: Add Car/Bike columns to parking_lots if not exists and backfill
  try {
    const columns = db.prepare("PRAGMA table_info(parking_lots)").all() as any[];
    if (!columns.some(c => c.name === 'carSlots')) {
       db.exec(`ALTER TABLE parking_lots ADD COLUMN carSlots INTEGER DEFAULT 0`);
       db.exec(`UPDATE parking_lots SET carSlots = totalSlots`);
    }
    if (!columns.some(c => c.name === 'bikeSlots')) {
       db.exec(`ALTER TABLE parking_lots ADD COLUMN bikeSlots INTEGER DEFAULT 0`);
    }
    if (!columns.some(c => c.name === 'carRate')) {
       db.exec(`ALTER TABLE parking_lots ADD COLUMN carRate REAL DEFAULT 0`);
       db.exec(`UPDATE parking_lots SET carRate = hourlyRate`);
    }
    if (!columns.some(c => c.name === 'bikeRate')) {
       db.exec(`ALTER TABLE parking_lots ADD COLUMN bikeRate REAL DEFAULT 0`);
       db.exec(`UPDATE parking_lots SET bikeRate = hourlyRate * 0.5`); // Default bike rate to 50%
    }
    if (!columns.some(c => c.name === 'parkingArea')) {
       db.exec(`ALTER TABLE parking_lots ADD COLUMN parkingArea TEXT`);
    }
  } catch (e) { console.error('Migration error (parking_lots car/bike/area):', e); }

  // Migration: Add vehicleType to parking_sessions if not exists
  try {
    const columns = db.prepare("PRAGMA table_info(parking_sessions)").all() as any[];
    if (!columns.some(c => c.name === 'vehicleType')) {
       db.exec(`ALTER TABLE parking_sessions ADD COLUMN vehicleType TEXT DEFAULT 'CAR'`);
    }
  } catch (e) { console.error('Migration error (parking_sessions vehicleType):', e); }

  // Migration: Add vehicleType to customer_bookings if not exists
  try {
    const columns = db.prepare("PRAGMA table_info(customer_bookings)").all() as any[];
    if (!columns.some(c => c.name === 'vehicleType')) {
       db.exec(`ALTER TABLE customer_bookings ADD COLUMN vehicleType TEXT DEFAULT 'CAR'`);
    }
    if (!columns.some(c => c.name === 'parkingArea')) {
       db.exec(`ALTER TABLE customer_bookings ADD COLUMN parkingArea TEXT`);
    }
  } catch (e) { console.error('Migration error (customer_bookings vehicleType/area):', e); }

  // Migration: Add parkingArea to parking_sessions if not exists
  try {
    const columns = db.prepare("PRAGMA table_info(parking_sessions)").all() as any[];
    if (!columns.some(c => c.name === 'parkingArea')) {
       db.exec(`ALTER TABLE parking_sessions ADD COLUMN parkingArea TEXT`);
    }
  } catch (e) { console.error('Migration error (parking_sessions parkingArea):', e); }

  // Migration: Add lat/lng and isDeleted to parking_lots
  try {
    const columns = db.prepare("PRAGMA table_info(parking_lots)").all() as any[];
    if (!columns.some(c => c.name === 'latitude')) {
       db.exec(`ALTER TABLE parking_lots ADD COLUMN latitude REAL`);
    }
    if (!columns.some(c => c.name === 'longitude')) {
       db.exec(`ALTER TABLE parking_lots ADD COLUMN longitude REAL`);
    }

    // Migration: Add isDeleted to parking_lots
    if (!columns.some(c => c.name === 'isDeleted')) {
       db.exec(`ALTER TABLE parking_lots ADD COLUMN isDeleted INTEGER DEFAULT 0`);
    }
    if (!columns.some(c => c.name === 'deletedAt')) {
       db.exec(`ALTER TABLE parking_lots ADD COLUMN deletedAt DATETIME`);
    }

    // Refresh trash_parkings view just in case
    db.exec(`DROP VIEW IF EXISTS trash_parkings`);
    db.exec(`
      CREATE VIEW trash_parkings AS
      SELECT 
        p.id, 
        p.name, 
        p.location, 
        p.parkingArea, 
        p.totalSlots, 
        p.carRate, 
        p.bikeRate, 
        p.deletedAt,
        a.username as ownerName,
        a.email as ownerEmail
      FROM parking_lots p
      JOIN admins a ON p.ownerId = a.id
      WHERE p.isDeleted = 1
    `);
  } catch (e) {
    console.error('Migration error (lat/lng/isDeleted):', e);
  }

  // 7. Seed missing complaints if none exist for analytics testing
  try {
    const existingComplaints = db.prepare('SELECT COUNT(*) as count FROM complaints').get() as any;
    if (existingComplaints.count === 0) {
      db.prepare("INSERT INTO complaints (id, userId, userType, subject, description, status) VALUES ('comp-1', 'cust-1', 'CUSTOMER', 'Payment Failed', 'Money deducted but booking failed', 'PENDING')").run();
      db.prepare("INSERT INTO complaints (id, userId, userType, subject, description, status) VALUES ('comp-2', 'owner-1', 'OWNER', 'App Crashing', 'Cannot see my dashboard numbers properly', 'PENDING')").run();
      db.prepare("INSERT INTO complaints (id, userId, userType, subject, description, status, resolvedAt) VALUES ('comp-3', 'cust-2', 'CUSTOMER', 'Slot Occupied', 'Someone took my reserved slot', 'RESOLVED', datetime('now', '-2 days'))").run();
    }
  } catch (e) {
    console.error('Migration error (complaints seed):', e);
  }

  // Create indexes for performance
  db.exec(`CREATE INDEX IF NOT EXISTS idx_sessions_lot_status ON parking_sessions(parkingLotId, status)`);
  db.exec(`CREATE INDEX IF NOT EXISTS idx_sessions_plate ON parking_sessions(plateNumber)`);
  db.exec(`CREATE INDEX IF NOT EXISTS idx_reservations_lot_status ON reservations(parkingLotId, status)`);
  db.exec(`CREATE INDEX IF NOT EXISTS idx_reservations_plate ON reservations(plateNumber)`);
  db.exec(`CREATE INDEX IF NOT EXISTS idx_customers_email ON customers(email)`);
  db.exec(`CREATE INDEX IF NOT EXISTS idx_bookings_customer ON customer_bookings(customerId)`);
  db.exec(`CREATE INDEX IF NOT EXISTS idx_bookings_lot_status ON customer_bookings(parkingLotId, status)`);
};

// Run initialization
initDb();

export default db;
