const Database = require('better-sqlite3');
const path = require('path');
const dbPath = path.join(process.cwd(), 'parking.db');
const db = new Database(dbPath);
const tableInfo = db.prepare("SELECT sql FROM sqlite_master WHERE type='table' AND name='customer_bookings'").get();
console.log(tableInfo.sql);
db.close();
