# 🅿️ ParkNet — Smart Parking Management System

A full-stack **Smart Parking Management System** with three integrated portals — Customer, Owner, and Admin — built with Next.js, React, TypeScript, SQLite, and Razorpay.

![Next.js](https://img.shields.io/badge/Next.js-16-black?logo=next.js)
![React](https://img.shields.io/badge/React-19-61DAFB?logo=react)
![TypeScript](https://img.shields.io/badge/TypeScript-5.7-3178C6?logo=typescript)
![SQLite](https://img.shields.io/badge/SQLite-Database-003B57?logo=sqlite)
![Razorpay](https://img.shields.io/badge/Razorpay-Payments-0C2451)
![Capacitor](https://img.shields.io/badge/Capacitor-Android-119EFF?logo=capacitor)

---

## ✨ Features

### 👤 Customer Portal
- 🔍 **GPS-powered nearby parking search** (Haversine formula + Capacitor Geolocation)
- 🎫 **Online slot booking** with vehicle type selection (Car/Bike)
- 💳 **Razorpay payment integration** with 50% advance model
- 📊 **Booking dashboard** with status tracking (Pending → Booked → Completed)
- 🗺️ **Google Maps navigation** to parking lot

### 🏢 Owner Portal
- 📊 **Real-time dashboard** with live car/bike occupancy split
- 🚗 **Session management** — active sessions with duration timers
- ⚙️ **Lot configuration** — car/bike slots, hourly rates, buffer time
- 🚪 **Manual exit processing** with auto charge calculation
- 🔄 **Auto-sync** with customer portal bookings

### 🛡️ Admin Portal
- 📈 **7-point analytics suite** — Booking, Revenue, Usage, Users, Owners, Complaints, Real-Time
- 👥 **User & owner management** — add, view, delete with cascading cleanup
- 📋 **Global booking monitor** — unified view of portal + walk-in bookings
- 🗃️ **Database explorer** — raw table viewer for debugging

---

## 🏗️ Tech Stack

| Layer | Technology | Purpose |
|---|---|---|
| Frontend | React 19, Tailwind CSS 4, Framer Motion | UI components, styling, animations |
| Framework | Next.js 16 (App Router) | SSR, Server Actions, API routes, middleware |
| Language | TypeScript 5.7 | Full-stack type safety |
| Database | SQLite (better-sqlite3) | Embedded DB with WAL mode |
| Payments | Razorpay | UPI/Card checkout + HMAC-SHA256 verification |
| Mobile | Capacitor 8 | Android APK wrapper with native Geolocation |
| Auth | Custom (scrypt + cookies) | Password hashing, httpOnly session cookies |
| Charts | Recharts 3 | Analytics dashboards |
| Icons | Lucide React | SVG icon library |

---

## 🚀 Getting Started

### Prerequisites
- **Node.js** 18+ 
- **npm** 9+

### Installation

```bash
# 1. Clone the repo
git clone https://github.com/YOUR_USERNAME/parknet.git
cd parknet

# 2. Install dependencies
npm install

# 3. Set up environment variables
cp .env.example .env
# Edit .env and add your Razorpay keys

# 4. Run development server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

### Default Credentials

| Portal | Username | Password |
|---|---|---|
| Admin | `admin` | `admin123` |
| Owner | `owner` | `owner123` |
| Customer | — | Register at `/customer/register` |

---

## 📁 Project Structure

```
web/
├── app/
│   ├── actions/          # Server Actions (11 files)
│   │   ├── admin.ts      # Admin management
│   │   ├── analytics.ts  # 7-point analytics
│   │   ├── auth.ts       # Owner/Admin auth
│   │   ├── booking.ts    # Customer bookings
│   │   ├── customer.ts   # Customer auth
│   │   ├── dashboard.ts  # Owner dashboard data
│   │   ├── parking.ts    # Lot management + GPS search
│   │   └── payment.ts    # Walk-in payment
│   ├── admin/            # Admin Portal pages
│   ├── customer/         # Customer Portal pages
│   ├── dashboard/        # Owner Dashboard
│   ├── api/              # API routes
│   └── page.tsx          # Landing page
├── components/           # Shared UI components
├── lib/
│   ├── db.ts             # Database init + migrations
│   ├── auth-utils.ts     # scrypt hashing
│   └── types.ts          # TypeScript interfaces
├── middleware.ts          # Route protection
└── services/             # Client-side services
```

---

## 🗄️ Database Schema

| Table | Purpose |
|---|---|
| `customers` | Registered driver accounts |
| `admins` | Owner + Admin accounts (role-based) |
| `parking_lots` | Parking area definitions with GPS coordinates |
| `parking_sessions` | Walk-in and portal-synced sessions |
| `customer_bookings` | Online bookings with payment tracking |
| `reservations` | Advance slot reservations |
| `complaints` | User/owner complaint tracking |

The database **auto-migrates on startup** — missing columns and tables are detected and created automatically.

---

## 📱 Mobile App (Android)

The app is wrapped using **Capacitor** for Android:

```bash
# Build and sync
npx cap sync android

# Open in Android Studio
npx cap open android
```

---

## 🔒 Security

- **Passwords**: Hashed with `scryptSync` + random 16-byte salt
- **Comparison**: `timingSafeEqual` to prevent timing attacks
- **Sessions**: `httpOnly` cookies (not accessible via JavaScript)
- **Payments**: HMAC-SHA256 signature verification
- **Routes**: Middleware-enforced role-based access control

---

## 📄 License

This project is for educational purposes.

---

<p align="center">
  <strong>ParkNet</strong> — Smart Parking for a Smarter City 🚗
</p>
