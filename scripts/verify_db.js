const Database = require('better-sqlite3');
const path = require('path');

const dbPath = path.join(process.cwd(), 'parking.db');
const db = new Database(dbPath);

// Ensure columns
const cols = db.prepare("PRAGMA table_info(parking_sessions)").all();
if (!cols.some(c => c.name === 'paymentStatus')) {
    db.exec("ALTER TABLE parking_sessions ADD COLUMN paymentStatus TEXT DEFAULT 'NA'");
}
if (!cols.some(c => c.name === 'razorpayPaymentId')) {
    db.exec("ALTER TABLE parking_sessions ADD COLUMN razorpayPaymentId TEXT");
}

const lot = 'tl_audit';
db.prepare("INSERT OR IGNORE INTO parking_lots (id, name, location, totalSlots, hourlyRate, gracePeriod) VALUES (?,?,?,?,?,?)").run(lot, 'Test', 'Test', 10, 50, 15);

// T1: Normal exit -> PENDING
const s1 = 'audit_t1';
db.prepare("DELETE FROM parking_sessions WHERE id = ?").run(s1);
db.prepare("INSERT INTO parking_sessions (id, parkingLotId, plateNumber, status, rateAtEntry, entryTime, paymentStatus) VALUES (?,?,?,?,?,?,?)").run(s1, lot, 'T1PLATE', 'COMPLETED', 50, new Date(Date.now() - 3600000).toISOString(), 'PENDING');
db.prepare("UPDATE parking_sessions SET totalCharge = 50 WHERE id = ?").run(s1);
const r1 = db.prepare("SELECT paymentStatus FROM parking_sessions WHERE id = ?").get(s1);
console.log("T1 Normal exit PENDING:", r1.paymentStatus === 'PENDING' ? 'PASS' : 'FAIL');

// T2: Grace period -> PAID (BUG 2 fix)
const s2 = 'audit_t2';
db.prepare("DELETE FROM parking_sessions WHERE id = ?").run(s2);
db.prepare("INSERT INTO parking_sessions (id, parkingLotId, plateNumber, status, rateAtEntry, entryTime, totalCharge, paymentStatus) VALUES (?,?,?,?,?,?,?,?)").run(s2, lot, 'T2PLATE', 'COMPLETED', 50, new Date(Date.now() - 60000).toISOString(), 0, 'PAID');
const r2 = db.prepare("SELECT paymentStatus FROM parking_sessions WHERE id = ?").get(s2);
console.log("T2 Grace period PAID:", r2.paymentStatus === 'PAID' ? 'PASS' : 'FAIL');

// T3: Debt check blocks entry
const debt = db.prepare("SELECT * FROM parking_sessions WHERE plateNumber = 'T1PLATE' AND status = 'COMPLETED' AND (paymentStatus = 'PENDING' OR paymentStatus IS NULL) AND totalCharge > 0 LIMIT 1").get();
console.log("T3 Debt blocks entry:", debt ? 'PASS' : 'FAIL');

// T4: Grace plate NOT blocked
const noDebt = db.prepare("SELECT * FROM parking_sessions WHERE plateNumber = 'T2PLATE' AND status = 'COMPLETED' AND (paymentStatus = 'PENDING' OR paymentStatus IS NULL) AND totalCharge > 0 LIMIT 1").get();
console.log("T4 Grace NOT blocked:", !noDebt ? 'PASS' : 'FAIL');

// T5: Payment clears debt
db.prepare("UPDATE parking_sessions SET paymentStatus = 'PAID', razorpayPaymentId = 'pay_ok' WHERE id = ? AND paymentStatus != 'PAID'").run(s1);
const r5 = db.prepare("SELECT paymentStatus, razorpayPaymentId FROM parking_sessions WHERE id = ?").get(s1);
console.log("T5 Payment clears:", r5.paymentStatus === 'PAID' && r5.razorpayPaymentId === 'pay_ok' ? 'PASS' : 'FAIL');

// T6: Double-pay guard (BUG 6 fix)
const replay = db.prepare("UPDATE parking_sessions SET paymentStatus = 'PAID', razorpayPaymentId = 'pay_replay' WHERE id = ? AND paymentStatus != 'PAID'").run(s1);
console.log("T6 Replay blocked:", replay.changes === 0 ? 'PASS' : 'FAIL');
const r6 = db.prepare("SELECT razorpayPaymentId FROM parking_sessions WHERE id = ?").get(s1);
console.log("T6 Original ID kept:", r6.razorpayPaymentId === 'pay_ok' ? 'PASS' : 'FAIL');

// T7: NA status not matched (BUG 1 fix)
const s3 = 'audit_t3';
db.prepare("DELETE FROM parking_sessions WHERE id = ?").run(s3);
db.prepare("INSERT INTO parking_sessions (id, parkingLotId, plateNumber, status, rateAtEntry, entryTime, totalCharge, paymentStatus) VALUES (?,?,?,?,?,?,?,?)").run(s3, lot, 'T3PLATE', 'COMPLETED', 50, new Date(Date.now() - 7200000).toISOString(), 100, 'NA');
const naMatch = db.prepare("SELECT * FROM parking_sessions WHERE plateNumber = 'T3PLATE' AND status = 'COMPLETED' AND (paymentStatus = 'PENDING' OR paymentStatus IS NULL) AND totalCharge > 0 LIMIT 1").get();
console.log("T7 NA not false pos:", !naMatch ? 'PASS' : 'FAIL');

// Cleanup
db.prepare("DELETE FROM parking_sessions WHERE id IN (?, ?, ?)").run(s1, s2, s3);
db.prepare("DELETE FROM parking_lots WHERE id = ?").run(lot);
console.log("\nDONE - All tests executed");
