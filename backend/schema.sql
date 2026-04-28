 CREATE DATABASE IF NOT EXISTS soyo_hotel;
USE soyo_hotel;

CREATE TABLE rooms (
    room_id INT AUTO_INCREMENT PRIMARY KEY,
    room_number VARCHAR(10) NOT NULL UNIQUE,
    room_type ENUM('single', 'double', 'suite', 'deluxe') NOT NULL,
    floor INT NOT NULL,
    price_per_night DECIMAL(10,2) NOT NULL,
    status ENUM('available', 'occupied', 'maintenance', 'reserved') DEFAULT 'available',
    amenities TEXT,
    max_occupancy INT DEFAULT 2,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE guests (
    guest_id INT AUTO_INCREMENT PRIMARY KEY,
    full_name VARCHAR(100) NOT NULL,
    email VARCHAR(100) UNIQUE,
    phone VARCHAR(20) NOT NULL,
    id_type ENUM('aadhar', 'passport', 'driving_license', 'voter_id') NOT NULL,
    id_number VARCHAR(50) NOT NULL,
    address TEXT,
    nationality VARCHAR(50) DEFAULT 'Indian',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE bookings (
    booking_id INT AUTO_INCREMENT PRIMARY KEY,
    guest_id INT NOT NULL,
    room_id INT NOT NULL,
    check_in DATE NOT NULL,
    check_out DATE NOT NULL,
    adults INT DEFAULT 1,
    children INT DEFAULT 0,
    total_amount DECIMAL(10,2),
    advance_paid DECIMAL(10,2) DEFAULT 0,
    status ENUM('confirmed', 'checked_in', 'checked_out', 'cancelled') DEFAULT 'confirmed',
    special_requests TEXT,
    booked_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (guest_id) REFERENCES guests(guest_id) ON DELETE CASCADE,
    FOREIGN KEY (room_id) REFERENCES rooms(room_id) ON DELETE CASCADE
);

CREATE TABLE services (
    service_id INT AUTO_INCREMENT PRIMARY KEY,
    service_name VARCHAR(100) NOT NULL,
    category ENUM('food', 'laundry', 'spa', 'transport', 'other') NOT NULL,
    price DECIMAL(10,2) NOT NULL,
    description TEXT
);

CREATE TABLE service_orders (
    order_id INT AUTO_INCREMENT PRIMARY KEY,
    booking_id INT NOT NULL,
    service_id INT NOT NULL,
    quantity INT DEFAULT 1,
    order_time TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    status ENUM('pending', 'delivered', 'cancelled') DEFAULT 'pending',
    total_price DECIMAL(10,2),
    notes TEXT,
    FOREIGN KEY (booking_id) REFERENCES bookings(booking_id) ON DELETE CASCADE,
    FOREIGN KEY (service_id) REFERENCES services(service_id)
);

CREATE TABLE payments (
    payment_id INT AUTO_INCREMENT PRIMARY KEY,
    booking_id INT NOT NULL,
    amount DECIMAL(10,2) NOT NULL,
    payment_mode ENUM('cash', 'card', 'upi', 'net_banking') NOT NULL,
    payment_type ENUM('advance', 'partial', 'full', 'service') NOT NULL,
    transaction_ref VARCHAR(100),
    paid_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    notes TEXT,
    FOREIGN KEY (booking_id) REFERENCES bookings(booking_id) ON DELETE CASCADE
);

CREATE TABLE staff (
    staff_id INT AUTO_INCREMENT PRIMARY KEY,
    full_name VARCHAR(100) NOT NULL,
    role ENUM('receptionist', 'manager', 'housekeeping', 'chef', 'security') NOT NULL,
    phone VARCHAR(20),
    email VARCHAR(100) UNIQUE,
    shift ENUM('morning', 'evening', 'night') DEFAULT 'morning',
    salary DECIMAL(10,2),
    joined_date DATE,
    is_active TINYINT DEFAULT 1
);

CREATE TABLE housekeeping (
    task_id INT AUTO_INCREMENT PRIMARY KEY,
    room_id INT NOT NULL,
    assigned_to INT,
    task_type ENUM('cleaning', 'maintenance', 'inspection', 'turndown') NOT NULL,
    status ENUM('pending', 'in_progress', 'done') DEFAULT 'pending',
    scheduled_date DATE,
    completed_at TIMESTAMP NULL,
    notes TEXT,
    FOREIGN KEY (room_id) REFERENCES rooms(room_id),
    FOREIGN KEY (assigned_to) REFERENCES staff(staff_id)
);

-- Stored Procedure: Auto-calculate booking total
DELIMITER //
CREATE PROCEDURE calculate_booking_total(IN bid INT)
BEGIN
    DECLARE nights INT;
    DECLARE room_price DECIMAL(10,2);
    DECLARE service_total DECIMAL(10,2);
    DECLARE total DECIMAL(10,2);

    SELECT DATEDIFF(check_out, check_in), r.price_per_night
    INTO nights, room_price
    FROM bookings b JOIN rooms r ON b.room_id = r.room_id
    WHERE b.booking_id = bid;

    SELECT COALESCE(SUM(total_price), 0)
    INTO service_total
    FROM service_orders
    WHERE booking_id = bid AND status != 'cancelled';

    SET total = (nights * room_price) + service_total;

    UPDATE bookings SET total_amount = total WHERE booking_id = bid;
END //
DELIMITER ;

-- Stored Procedure: Check-In guest
DELIMITER //
CREATE PROCEDURE checkin_guest(IN bid INT)
BEGIN
    DECLARE rid INT;
    SELECT room_id INTO rid FROM bookings WHERE booking_id = bid;
    UPDATE bookings SET status = 'checked_in' WHERE booking_id = bid;
    UPDATE rooms SET status = 'occupied' WHERE room_id = rid;
END //
DELIMITER ;

-- Stored Procedure: Check-Out guest
DELIMITER //
CREATE PROCEDURE checkout_guest(IN bid INT)
BEGIN
    DECLARE rid INT;
    SELECT room_id INTO rid FROM bookings WHERE booking_id = bid;
    UPDATE bookings SET status = 'checked_out' WHERE booking_id = bid;
    UPDATE rooms SET status = 'available' WHERE room_id = rid;
    CALL calculate_booking_total(bid);
END //
DELIMITER ;

-- View: Full booking details
CREATE VIEW booking_details AS
SELECT
    b.booking_id,
    g.full_name AS guest_name,
    g.phone,
    g.email,
    r.room_number,
    r.room_type,
    r.floor,
    b.check_in,
    b.check_out,
    DATEDIFF(b.check_out, b.check_in) AS nights,
    r.price_per_night,
    b.adults,
    b.children,
    b.total_amount,
    b.advance_paid,
    (b.total_amount - b.advance_paid) AS balance_due,
    b.status,
    b.special_requests,
    b.booked_at
FROM bookings b
JOIN guests g ON b.guest_id = g.guest_id
JOIN rooms r ON b.room_id = r.room_id;

-- View: Revenue summary
CREATE VIEW revenue_summary AS
SELECT
    DATE(paid_at) AS date,
    SUM(amount) AS total_revenue,
    COUNT(*) AS transactions,
    SUM(CASE WHEN payment_mode = 'cash' THEN amount ELSE 0 END) AS cash_revenue,
    SUM(CASE WHEN payment_mode = 'upi' THEN amount ELSE 0 END) AS upi_revenue,
    SUM(CASE WHEN payment_mode = 'card' THEN amount ELSE 0 END) AS card_revenue
FROM payments
GROUP BY DATE(paid_at);

-- Trigger: auto-update room status on booking cancel
DELIMITER //
CREATE TRIGGER after_booking_cancel
AFTER UPDATE ON bookings
FOR EACH ROW
BEGIN
    IF NEW.status = 'cancelled' AND OLD.status != 'cancelled' THEN
        UPDATE rooms SET status = 'available' WHERE room_id = NEW.room_id;
    END IF;
END //
DELIMITER ;

-- Seed data
INSERT INTO rooms (room_number, room_type, floor, price_per_night, amenities, max_occupancy) VALUES
('101', 'single', 1, 1500, 'AC, TV, WiFi', 1),
('102', 'single', 1, 1500, 'AC, TV, WiFi', 1),
('103', 'double', 1, 2500, 'AC, TV, WiFi, Mini Bar', 2),
('201', 'double', 2, 2500, 'AC, TV, WiFi, Mini Bar', 2),
('202', 'deluxe', 2, 4000, 'AC, TV, WiFi, Mini Bar, Jacuzzi', 3),
('203', 'deluxe', 2, 4000, 'AC, TV, WiFi, Mini Bar, Jacuzzi', 3),
('301', 'suite', 3, 8000, 'AC, TV, WiFi, Mini Bar, Jacuzzi, Private Lounge', 4),
('302', 'suite', 3, 8500, 'AC, TV, WiFi, Mini Bar, Jacuzzi, Private Lounge, Sea View', 4);

INSERT INTO services (service_name, category, price, description) VALUES
('Breakfast Buffet', 'food', 350, 'Full breakfast buffet per person'),
('Room Service', 'food', 200, 'Food delivered to room'),
('Laundry - Per Kg', 'laundry', 150, 'Laundry service per kg'),
('Airport Pickup', 'transport', 800, 'One-way airport transfer'),
('Spa Session', 'spa', 1200, '60 minute relaxation spa'),
('Late Checkout', 'other', 500, 'Checkout extended by 3 hours');

INSERT INTO staff (full_name, role, phone, email, shift, salary, joined_date) VALUES
('Rajesh Kumar', 'manager', '9876543210', 'rajesh@soyo.com', 'morning', 45000, '2022-01-10'),
('Priya Sharma', 'receptionist', '9876543211', 'priya@soyo.com', 'morning', 25000, '2022-03-15'),
('Anil Verma', 'receptionist', '9876543212', 'anil@soyo.com', 'evening', 25000, '2023-01-20'),
('Sunita Devi', 'housekeeping', '9876543213', NULL, 'morning', 18000, '2022-06-01'),
('Ramesh Singh', 'security', '9876543214', NULL, 'night', 20000, '2021-11-05');
