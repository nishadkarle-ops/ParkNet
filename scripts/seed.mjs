import Database from 'better-sqlite3';
import path from 'path';

const dbPath = path.join(process.cwd(), 'parking.db');
const db = new Database(dbPath);

function hashPassword(password) {
    return Buffer.from(password).toString('base64').split('').reverse().join('');
}

// Owners
db.prepare('INSERT OR IGNORE INTO admins (id, username, password, role) VALUES (?, ?, ?, ?)').run(
    'owner-2', 'city_parking', hashPassword('password123'), 'OWNER'
);
db.prepare('INSERT OR IGNORE INTO admins (id, username, password, role) VALUES (?, ?, ?, ?)').run(
    'owner-3', 'mall_parking', hashPassword('password123'), 'OWNER'
);
db.prepare('INSERT OR IGNORE INTO admins (id, username, password, role) VALUES (?, ?, ?, ?)').run(
    'owner-4', 'airport_parking', hashPassword('password123'), 'OWNER'
);

// Parking Lots
db.prepare(`INSERT OR IGNORE INTO parking_lots (id, name, location, totalSlots, hourlyRate, ownerId, carSlots, bikeSlots, carRate, bikeRate) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`).run(
    'lot-1', 'Central Plaza Parking', 'Downtown, Main St', 100, 50, 'owner-1', 70, 30, 50, 20
);
db.prepare(`INSERT OR IGNORE INTO parking_lots (id, name, location, totalSlots, hourlyRate, ownerId, carSlots, bikeSlots, carRate, bikeRate) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`).run(
    'lot-2', 'City Mall Basement', 'Westend, City Mall', 200, 40, 'owner-2', 150, 50, 40, 15
);
db.prepare(`INSERT OR IGNORE INTO parking_lots (id, name, location, totalSlots, hourlyRate, ownerId, carSlots, bikeSlots, carRate, bikeRate) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`).run(
    'lot-3', 'Airport Terminal 1', 'Airport Road', 500, 100, 'owner-4', 400, 100, 100, 50
);

// Customers
db.prepare(`INSERT OR IGNORE INTO customers (id, name, phone, email, password, address) VALUES (?, ?, ?, ?, ?, ?)`).run(
    'cust-1', 'John Doe', '9876543210', 'john@example.com', hashPassword('password123'), '123 Elm St'
);
db.prepare(`INSERT OR IGNORE INTO customers (id, name, phone, email, password, address) VALUES (?, ?, ?, ?, ?, ?)`).run(
    'cust-2', 'Jane Smith', '8765432109', 'jane@example.com', hashPassword('password123'), '456 Oak St'
);
db.prepare(`INSERT OR IGNORE INTO customers (id, name, phone, email, password, address) VALUES (?, ?, ?, ?, ?, ?)`).run(
    'cust-3', 'Robert Fox', '7890123456', 'robert@example.com', hashPassword('password123'), '789 Pine St'
);
db.prepare(`INSERT OR IGNORE INTO customers (id, name, phone, email, password, address) VALUES (?, ?, ?, ?, ?, ?)`).run(
    'cust-4', 'Eleanor Pena', '6543210987', 'eleanor@example.com', hashPassword('password123'), '321 Maple St'
);

// Past Customer Bookings
db.prepare(`INSERT OR IGNORE INTO customer_bookings (id, customerId, parkingLotId, parkingLotName, vehiclePlate, entryTime, exitTime, duration, totalCharge, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`).run(
    'booking-1', 'cust-1', 'lot-1', 'Central Plaza Parking', 'ABC-1234', new Date(Date.now() - 86400000).toISOString(), new Date(Date.now() - 82800000).toISOString(), 1, 50, 'COMPLETED'
);
db.prepare(`INSERT OR IGNORE INTO customer_bookings (id, customerId, parkingLotId, parkingLotName, vehiclePlate, entryTime, exitTime, duration, totalCharge, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`).run(
    'booking-2', 'cust-2', 'lot-2', 'City Mall Basement', 'XYZ-9876', new Date(Date.now() - 172800000).toISOString(), new Date(Date.now() - 165600000).toISOString(), 2, 80, 'COMPLETED'
);
db.prepare(`INSERT OR IGNORE INTO customer_bookings (id, customerId, parkingLotId, parkingLotName, vehiclePlate, entryTime, exitTime, duration, totalCharge, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`).run(
    'booking-4', 'cust-3', 'lot-1', 'Central Plaza Parking', 'MNO-1111', new Date(Date.now() - 400000000).toISOString(), new Date(Date.now() - 390000000).toISOString(), 2, 100, 'COMPLETED'
);
db.prepare(`INSERT OR IGNORE INTO customer_bookings (id, customerId, parkingLotId, parkingLotName, vehiclePlate, entryTime, exitTime, duration, totalCharge, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`).run(
    'booking-5', 'cust-4', 'lot-3', 'Airport Terminal 1', 'DEF-5555', new Date(Date.now() - 250000000).toISOString(), new Date(Date.now() - 220000000).toISOString(), 5, 500, 'COMPLETED'
);

// Active Customer Bookings
db.prepare(`INSERT OR IGNORE INTO customer_bookings (id, customerId, parkingLotId, parkingLotName, vehiclePlate, entryTime, duration, totalCharge, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`).run(
    'booking-3', 'cust-1', 'lot-3', 'Airport Terminal 1', 'ABC-1234', new Date(Date.now() - 3600000).toISOString(), 12, 1200, 'ACTIVE'
);
db.prepare(`INSERT OR IGNORE INTO customer_bookings (id, customerId, parkingLotId, parkingLotName, vehiclePlate, entryTime, duration, totalCharge, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`).run(
    'booking-6', 'cust-2', 'lot-2', 'City Mall Basement', 'XYZ-9876', new Date(Date.now() - 1800000).toISOString(), 4, 160, 'ACTIVE'
);

// Past Parking Sessions (Walk in)
db.prepare(`INSERT OR IGNORE INTO parking_sessions (id, parkingLotId, location, plateNumber, entryTime, exitTime, rateAtEntry, totalCharge, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`).run(
    'session-1', 'lot-1', 'Central Plaza Parking', 'GHI-5678', new Date(Date.now() - 50000000).toISOString(), new Date(Date.now() - 40000000).toISOString(), 50, 150, 'COMPLETED'
);
db.prepare(`INSERT OR IGNORE INTO parking_sessions (id, parkingLotId, location, plateNumber, entryTime, exitTime, rateAtEntry, totalCharge, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`).run(
    'session-2', 'lot-2', 'City Mall Basement', 'JKL-4321', new Date(Date.now() - 20000000).toISOString(), new Date(Date.now() - 10000000).toISOString(), 40, 120, 'COMPLETED'
);
db.prepare(`INSERT OR IGNORE INTO parking_sessions (id, parkingLotId, location, plateNumber, entryTime, exitTime, rateAtEntry, totalCharge, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`).run(
    'session-4', 'lot-3', 'Airport Terminal 1', 'QRS-8888', new Date(Date.now() - 100000000).toISOString(), new Date(Date.now() - 50000000).toISOString(), 100, 800, 'COMPLETED'
);

// Active Parking Sessions
db.prepare(`INSERT OR IGNORE INTO parking_sessions (id, parkingLotId, location, plateNumber, entryTime, rateAtEntry, status) VALUES (?, ?, ?, ?, ?, ?, ?)`).run(
    'session-3', 'lot-1', 'Central Plaza Parking', 'TUV-1111', new Date(Date.now() - 1800000).toISOString(), 50, 'ACTIVE'
);
db.prepare(`INSERT OR IGNORE INTO parking_sessions (id, parkingLotId, location, plateNumber, entryTime, rateAtEntry, status) VALUES (?, ?, ?, ?, ?, ?, ?)`).run(
    'session-5', 'lot-2', 'City Mall Basement', 'WXY-2222', new Date(Date.now() - 5400000).toISOString(), 40, 'ACTIVE'
);

console.log("Database seeded successfully.");
