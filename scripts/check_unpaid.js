const Database = require('better-sqlite3');
const path = require('path');
const db = new Database(path.join(process.cwd(), 'parking.db'));

const rows = db.prepare(
    "SELECT id, plateNumber, totalCharge, paymentStatus, status, exitTime FROM parking_sessions WHERE status = 'COMPLETED' AND (paymentStatus = 'PENDING' OR paymentStatus IS NULL OR paymentStatus = 'NA') ORDER BY exitTime DESC LIMIT 10"
).all();

console.log("Unpaid/Legacy sessions found:", rows.length);
rows.forEach(r => console.log(JSON.stringify(r)));
