# SOYO Hotel Management System
### DBMS College Project — MySQL + Node.js + Vanilla JS

---

## Tech Stack
- **Database**: MySQL 8.x (heavily used — stored procedures, triggers, views, transactions)
- **Backend**: Node.js + Express.js
- **Frontend**: HTML, CSS, Vanilla JavaScript

---

## Database Features Used (for DBMS marks)

| Feature | Where Used |
|---|---|
| **DDL** | Tables: rooms, guests, bookings, services, service_orders, payments, staff, housekeeping |
| **DML** | INSERT, SELECT, UPDATE via all API endpoints |
| **Stored Procedures** | `checkin_guest`, `checkout_guest`, `calculate_booking_total` |
| **Triggers** | `after_booking_cancel` — auto-frees room on cancel |
| **Views** | `booking_details`, `revenue_summary` |
| **Transactions** | New booking endpoint — atomic room reservation + payment |
| **JOIN** | Multi-table JOINs in service orders, booking details, reports |
| **GROUP BY / Aggregates** | Revenue reports, occupancy reports, top-guest queries |
| **Subqueries** | Available room check (NOT IN subquery) |
| **Foreign Keys** | All tables linked with FK + CASCADE |
| **ENUM types** | Room status, booking status, payment mode, roles, etc. |
| **COALESCE / IFNULL** | Revenue calculations |

---

## Setup Instructions

### 1. MySQL Setup
```sql
-- In MySQL shell or MySQL Workbench:
source backend/schema.sql
```
This creates the database, all tables, procedures, triggers, views and seeds sample data.

### 2. Backend Setup
```bash
cd backend
npm install
```

Edit `server.js` line 10 — change `your_password` to your MySQL root password:
```js
password: 'your_password',
```

Start the server:
```bash
node server.js
# OR for auto-restart:
npx nodemon server.js
```

### 3. Open the App
Go to: **http://localhost:3000**

---

## Module Overview

| Module | Description |
|---|---|
| **Dashboard** | Live stats, today's check-ins/outs, room occupancy bars |
| **Rooms** | Visual room grid with status, add rooms, update status |
| **Bookings** | Full booking lifecycle — create, check-in, check-out, cancel |
| **Guests** | Register guests with ID proof, search, view history |
| **Services** | Room service orders, catalog, delivery tracking |
| **Housekeeping** | Task scheduling, assignment to staff, completion |
| **Payments** | Record payments, revenue dashboard by day/month |
| **Staff** | Staff directory with shifts and roles |
| **Reports** | Occupancy analytics, top guests by spend |

---

## ER Diagram (simplified)
```
guests ──< bookings >── rooms
               │
        service_orders >── services
               │
           payments
               
rooms ──< housekeeping >── staff
```

---

## Sample Credentials
No login system — designed for internal hotel reception use.
Database user: `root` (change in server.js)
