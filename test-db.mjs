import Database from 'better-sqlite3';
import path from 'path';

const dbPath = path.join(process.cwd(), 'parking.db');
const db = new Database(dbPath);

try {
  console.log("Checking getAdminAnalytics");
  const ownerPerformance = db.prepare(`
    SELECT 
      a.username as ownerName,
      SUM(COALESCE(s.totalBookings, 0) + COALESCE(c.totalBookings, 0)) as totalBookings,
      SUM(COALESCE(s.totalRevenue, 0) + COALESCE(c.totalRevenue, 0)) as totalRevenue
    FROM admins a
    LEFT JOIN parking_lots p ON a.id = p.ownerId
    LEFT JOIN (
      SELECT parkingLotId, COUNT(id) as totalBookings, SUM(CASE WHEN status = 'COMPLETED' THEN totalCharge ELSE 0 END) as totalRevenue
      FROM parking_sessions
      GROUP BY parkingLotId
    ) s ON p.id = s.parkingLotId
    LEFT JOIN (
      SELECT parkingLotName, COUNT(id) as totalBookings, SUM(CASE WHEN status = 'COMPLETED' THEN totalCharge ELSE 0 END) as totalRevenue
      FROM customer_bookings
      GROUP BY parkingLotName
    ) c ON p.name = c.parkingLotName
    WHERE a.role = 'OWNER'
    GROUP BY a.id
  `).all();
  console.log("ownerPerformance:", ownerPerformance);
  
  const capacity = db.prepare('SELECT SUM(totalSlots) as total FROM parking_lots').get();
  console.log("capacity:", capacity);
  
} catch(e) {
    console.error("\n\n*** ACTUAL ERROR ***\n\n", e.message, "\n\n");
}
