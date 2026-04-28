const express = require('express');
const mysql = require('mysql2/promise');
const cors = require('cors');
const path = require('path');

const app = express();
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, '../frontend')));

const dbConfig = {
    host: 'localhost',
    user: 'root',
    password: 'Shiva@456123',
    database: 'hotel_mgmt',
    waitForConnections: true,
    connectionLimit: 10
};

const pool = mysql.createPool(dbConfig);

async function query(sql, params = []) {
    const [rows] = await pool.execute(sql, params);
    return rows;
}

// ─── DASHBOARD ────────────────────────────────────────────────────────────────

app.get('/api/dashboard', async (req, res) => {
    try {
        const [occupied] = await pool.execute(
            "SELECT COUNT(*) AS count FROM rooms WHERE status = 'occupied'"
        );
        const [available] = await pool.execute(
            "SELECT COUNT(*) AS count FROM rooms WHERE status = 'available'"
        );
        const [todayCheckins] = await pool.execute(
            "SELECT COUNT(*) AS count FROM bookings WHERE check_in = CURDATE() AND status = 'confirmed'"
        );
        const [todayCheckouts] = await pool.execute(
            "SELECT COUNT(*) AS count FROM bookings WHERE check_out = CURDATE() AND status = 'checked_in'"
        );
        const [monthRevenue] = await pool.execute(
            "SELECT COALESCE(SUM(amount), 0) AS total FROM payments WHERE MONTH(paid_at) = MONTH(CURDATE()) AND YEAR(paid_at) = YEAR(CURDATE())"
        );
        const [pendingServices] = await pool.execute(
            "SELECT COUNT(*) AS count FROM service_orders WHERE status = 'pending'"
        );
        const recentBookings = await query(
            "SELECT booking_id, guest_name, room_number, room_type, check_in, check_out, status FROM booking_details ORDER BY booked_at DESC LIMIT 5"
        );
        const roomTypeStats = await query(
            "SELECT room_type, COUNT(*) AS total, SUM(status='available') AS available, SUM(status='occupied') AS occupied FROM rooms GROUP BY room_type"
        );

        res.json({
            occupied: occupied[0].count,
            available: available[0].count,
            todayCheckins: todayCheckins[0].count,
            todayCheckouts: todayCheckouts[0].count,
            monthRevenue: monthRevenue[0].total,
            pendingServices: pendingServices[0].count,
            recentBookings,
            roomTypeStats
        });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// ─── ROOMS ────────────────────────────────────────────────────────────────────

app.get('/api/rooms', async (req, res) => {
    try {
        const { status, type } = req.query;
        let sql = 'SELECT * FROM rooms WHERE 1=1';
        const params = [];
        if (status) { sql += ' AND status = ?'; params.push(status); }
        if (type) { sql += ' AND room_type = ?'; params.push(type); }
        sql += ' ORDER BY floor, room_number';
        const rooms = await query(sql, params);
        res.json(rooms);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.post('/api/rooms', async (req, res) => {
    try {
        const { room_number, room_type, floor, price_per_night, amenities, max_occupancy } = req.body;
        const result = await query(
            'INSERT INTO rooms (room_number, room_type, floor, price_per_night, amenities, max_occupancy) VALUES (?, ?, ?, ?, ?, ?)',
            [room_number, room_type, floor, price_per_night, amenities, max_occupancy]
        );
        res.json({ room_id: result.insertId, message: 'Room added' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.put('/api/rooms/:id/status', async (req, res) => {
    try {
        await query('UPDATE rooms SET status = ? WHERE room_id = ?', [req.body.status, req.params.id]);
        res.json({ message: 'Status updated' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.get('/api/rooms/available', async (req, res) => {
    try {
        const { check_in, check_out, type } = req.query;
        let sql = `
            SELECT r.* FROM rooms r
            WHERE r.status != 'maintenance'
            AND r.room_id NOT IN (
                SELECT room_id FROM bookings
                WHERE status IN ('confirmed', 'checked_in')
                AND NOT (check_out <= ? OR check_in >= ?)
            )
        `;
        const params = [check_in, check_out];
        if (type) { sql += ' AND r.room_type = ?'; params.push(type); }
        const rooms = await query(sql, params);
        res.json(rooms);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// ─── GUESTS ───────────────────────────────────────────────────────────────────

app.get('/api/guests', async (req, res) => {
    try {
        const { search } = req.query;
        let sql = 'SELECT * FROM guests';
        const params = [];
        if (search) {
            sql += ' WHERE full_name LIKE ? OR phone LIKE ? OR email LIKE ?';
            const s = `%${search}%`;
            params.push(s, s, s);
        }
        sql += ' ORDER BY created_at DESC';
        const guests = await query(sql, params);
        res.json(guests);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.post('/api/guests', async (req, res) => {
    try {
        const { full_name, email, phone, id_type, id_number, address, nationality } = req.body;
        const result = await query(
            'INSERT INTO guests (full_name, email, phone, id_type, id_number, address, nationality) VALUES (?, ?, ?, ?, ?, ?, ?)',
            [full_name, email || null, phone, id_type, id_number, address, nationality || 'Indian']
        );
        res.json({ guest_id: result.insertId, message: 'Guest registered' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.get('/api/guests/:id', async (req, res) => {
    try {
        const [guest] = await query('SELECT * FROM guests WHERE guest_id = ?', [req.params.id]);
        const history = await query(
            'SELECT * FROM booking_details WHERE guest_name = (SELECT full_name FROM guests WHERE guest_id = ?) ORDER BY booked_at DESC',
            [req.params.id]
        );
        res.json({ guest, history });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// ─── BOOKINGS ─────────────────────────────────────────────────────────────────

app.get('/api/bookings', async (req, res) => {
    try {
        const { status, date } = req.query;
        let sql = 'SELECT * FROM booking_details WHERE 1=1';
        const params = [];
        if (status) { sql += ' AND status = ?'; params.push(status); }
        if (date) { sql += ' AND (check_in = ? OR check_out = ?)'; params.push(date, date); }
        sql += ' ORDER BY booked_at DESC';
        const bookings = await query(sql, params);
        res.json(bookings);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.post('/api/bookings', async (req, res) => {
    const conn = await pool.getConnection();
    try {
        await conn.beginTransaction();
        const { guest_id, room_id, check_in, check_out, adults, children, advance_paid, special_requests, payment_mode } = req.body;

        const [roomRows] = await conn.execute('SELECT price_per_night FROM rooms WHERE room_id = ? FOR UPDATE', [room_id]);
        const nights = Math.ceil((new Date(check_out) - new Date(check_in)) / (1000 * 60 * 60 * 24));
        const total = roomRows[0].price_per_night * nights;

        const [result] = await conn.execute(
            'INSERT INTO bookings (guest_id, room_id, check_in, check_out, adults, children, total_amount, advance_paid, special_requests) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
            [guest_id, room_id, check_in, check_out, adults, children || 0, total, advance_paid || 0, special_requests || null]
        );

        const bookingId = result.insertId;

        if (advance_paid && parseFloat(advance_paid) > 0) {
            await conn.execute(
                'INSERT INTO payments (booking_id, amount, payment_mode, payment_type) VALUES (?, ?, ?, "advance")',
                [bookingId, advance_paid, payment_mode || 'cash']
            );
        }

        await conn.execute('UPDATE rooms SET status = "reserved" WHERE room_id = ?', [room_id]);
        await conn.commit();
        res.json({ booking_id: bookingId, total_amount: total, message: 'Booking confirmed' });
    } catch (err) {
        await conn.rollback();
        res.status(500).json({ error: err.message });
    } finally {
        conn.release();
    }
});

app.post('/api/bookings/:id/checkin', async (req, res) => {
    try {
        await pool.execute('CALL checkin_guest(?)', [req.params.id]);
        res.json({ message: 'Checked in successfully' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.post('/api/bookings/:id/checkout', async (req, res) => {
    try {
        await pool.execute('CALL checkout_guest(?)', [req.params.id]);
        const [booking] = await query('SELECT * FROM booking_details WHERE booking_id = ?', [req.params.id]);
        const paid = await query('SELECT COALESCE(SUM(amount), 0) AS paid FROM payments WHERE booking_id = ?', [req.params.id]);
        res.json({ booking, total_paid: paid[0].paid, message: 'Checked out' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.put('/api/bookings/:id/cancel', async (req, res) => {
    try {
        await query("UPDATE bookings SET status = 'cancelled' WHERE booking_id = ?", [req.params.id]);
        res.json({ message: 'Booking cancelled' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// ─── SERVICES ─────────────────────────────────────────────────────────────────

app.get('/api/services', async (req, res) => {
    try {
        const services = await query('SELECT * FROM services ORDER BY category');
        res.json(services);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.post('/api/service-orders', async (req, res) => {
    try {
        const { booking_id, service_id, quantity, notes } = req.body;
        const [svc] = await query('SELECT price FROM services WHERE service_id = ?', [service_id]);
        const total = svc.price * (quantity || 1);
        const result = await query(
            'INSERT INTO service_orders (booking_id, service_id, quantity, total_price, notes) VALUES (?, ?, ?, ?, ?)',
            [booking_id, service_id, quantity || 1, total, notes || null]
        );
        await pool.execute('CALL calculate_booking_total(?)', [booking_id]);
        res.json({ order_id: result.insertId, total_price: total });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.get('/api/service-orders', async (req, res) => {
    try {
        const orders = await query(`
            SELECT so.*, s.service_name, s.category, g.full_name AS guest_name, r.room_number
            FROM service_orders so
            JOIN services s ON so.service_id = s.service_id
            JOIN bookings b ON so.booking_id = b.booking_id
            JOIN guests g ON b.guest_id = g.guest_id
            JOIN rooms r ON b.room_id = r.room_id
            ORDER BY so.order_time DESC
        `);
        res.json(orders);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.put('/api/service-orders/:id/status', async (req, res) => {
    try {
        await query('UPDATE service_orders SET status = ? WHERE order_id = ?', [req.body.status, req.params.id]);
        res.json({ message: 'Updated' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// ─── PAYMENTS ─────────────────────────────────────────────────────────────────

app.post('/api/payments', async (req, res) => {
    try {
        const { booking_id, amount, payment_mode, payment_type, transaction_ref, notes } = req.body;
        const result = await query(
            'INSERT INTO payments (booking_id, amount, payment_mode, payment_type, transaction_ref, notes) VALUES (?, ?, ?, ?, ?, ?)',
            [booking_id, amount, payment_mode, payment_type, transaction_ref || null, notes || null]
        );
        const totalPaid = await query('SELECT SUM(amount) AS paid FROM payments WHERE booking_id = ?', [booking_id]);
        await query('UPDATE bookings SET advance_paid = ? WHERE booking_id = ?', [totalPaid[0].paid, booking_id]);
        res.json({ payment_id: result.insertId, message: 'Payment recorded' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.get('/api/payments/booking/:id', async (req, res) => {
    try {
        const payments = await query('SELECT * FROM payments WHERE booking_id = ? ORDER BY paid_at DESC', [req.params.id]);
        res.json(payments);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.get('/api/payments/revenue', async (req, res) => {
    try {
        const daily = await query('SELECT * FROM revenue_summary ORDER BY date DESC LIMIT 30');
        const monthly = await query(`
            SELECT MONTH(paid_at) AS month, YEAR(paid_at) AS year,
                   SUM(amount) AS revenue, COUNT(*) AS transactions
            FROM payments
            GROUP BY YEAR(paid_at), MONTH(paid_at)
            ORDER BY year DESC, month DESC LIMIT 12
        `);
        res.json({ daily, monthly });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// ─── STAFF ────────────────────────────────────────────────────────────────────

app.get('/api/staff', async (req, res) => {
    try {
        const staff = await query('SELECT * FROM staff WHERE is_active = 1 ORDER BY role, full_name');
        res.json(staff);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.post('/api/staff', async (req, res) => {
    try {
        const { full_name, role, phone, email, shift, salary, joined_date } = req.body;
        const result = await query(
            'INSERT INTO staff (full_name, role, phone, email, shift, salary, joined_date) VALUES (?, ?, ?, ?, ?, ?, ?)',
            [full_name, role, phone, email || null, shift, salary, joined_date]
        );
        res.json({ staff_id: result.insertId, message: 'Staff added' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// ─── HOUSEKEEPING ─────────────────────────────────────────────────────────────

app.get('/api/housekeeping', async (req, res) => {
    try {
        const tasks = await query(`
            SELECT h.*, r.room_number, r.floor, s.full_name AS assigned_to_name
            FROM housekeeping h
            JOIN rooms r ON h.room_id = r.room_id
            LEFT JOIN staff s ON h.assigned_to = s.staff_id
            ORDER BY h.scheduled_date, h.status
        `);
        res.json(tasks);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.post('/api/housekeeping', async (req, res) => {
    try {
        const { room_id, assigned_to, task_type, scheduled_date, notes } = req.body;
        const result = await query(
            'INSERT INTO housekeeping (room_id, assigned_to, task_type, scheduled_date, notes) VALUES (?, ?, ?, ?, ?)',
            [room_id, assigned_to || null, task_type, scheduled_date, notes || null]
        );
        res.json({ task_id: result.insertId, message: 'Task scheduled' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.put('/api/housekeeping/:id', async (req, res) => {
    try {
        const { status } = req.body;
        const completed = status === 'done' ? new Date() : null;
        await query('UPDATE housekeeping SET status = ?, completed_at = ? WHERE task_id = ?',
            [status, completed, req.params.id]);
        if (status === 'done') {
            const [task] = await query('SELECT room_id FROM housekeeping WHERE task_id = ?', [req.params.id]);
            const [room] = await query("SELECT status FROM rooms WHERE room_id = ?", [task.room_id]);
            if (room.status === 'maintenance') {
                await query("UPDATE rooms SET status = 'available' WHERE room_id = ?", [task.room_id]);
            }
        }
        res.json({ message: 'Task updated' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// ─── REPORTS ──────────────────────────────────────────────────────────────────

app.get('/api/reports/occupancy', async (req, res) => {
    try {
        const data = await query(`
            SELECT
                r.room_type,
                COUNT(*) AS total_rooms,
                SUM(r.status = 'occupied') AS occupied,
                ROUND(SUM(r.status = 'occupied') / COUNT(*) * 100, 1) AS occupancy_rate
            FROM rooms r
            GROUP BY r.room_type
        `);
        res.json(data);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.get('/api/reports/top-guests', async (req, res) => {
    try {
        const data = await query(`
            SELECT g.full_name, g.phone, COUNT(b.booking_id) AS total_bookings,
                   SUM(p.amount) AS total_spent
            FROM guests g
            JOIN bookings b ON g.guest_id = b.guest_id
            LEFT JOIN payments p ON b.booking_id = p.booking_id
            GROUP BY g.guest_id
            ORDER BY total_spent DESC
            LIMIT 10
        `);
        res.json(data);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.get('*', (req, res) => {
    res.sendFile(path.join(__dirname, '../frontend/index.html'));
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`SOYO Hotel running on http://localhost:${PORT}`));
