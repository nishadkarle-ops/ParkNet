const db = require('./lib/db.ts');

try {
  console.log("Checking getAdminStats");
  const lotCount = db.prepare('SELECT COUNT(*) as count FROM parking_lots').get();
  console.log("lotCount:", lotCount);
  
  const parkingSessionCount = db.prepare('SELECT COUNT(*) as count FROM parking_sessions').get();
  console.log("parkingSessionCount:", parkingSessionCount);
  
  const customerSessionCount = db.prepare('SELECT COUNT(*) as count FROM customer_bookings').get();
  console.log("customerSessionCount:", customerSessionCount);
  
  const parkingRevenue = db.prepare('SELECT SUM(totalCharge) as sum FROM parking_sessions WHERE status = "COMPLETED"').get();
  console.log("parkingRevenue:", parkingRevenue);
  
  const customerRevenue = db.prepare('SELECT SUM(totalCharge) as sum FROM customer_bookings WHERE status = "COMPLETED"').get();
  console.log("customerRevenue:", customerRevenue);
  
  const ownerCount = db.prepare('SELECT COUNT(*) as count FROM admins WHERE role = "OWNER"').get();
  console.log("ownerCount:", ownerCount);
  
  const customerCount = db.prepare('SELECT COUNT(*) as count FROM customers').get();
  console.log("customerCount:", customerCount);
  console.log("getAdminStats successful");
} catch (e) {
  console.error("Error in stats:", e);
}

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
} catch(e) {
    console.error("Error in analytics:", e);
}
