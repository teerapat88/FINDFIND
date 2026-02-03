-- FIND FIND Restaurant Booking Database Schema
-- Run this in Railway MySQL Console after deployment

-- Create users table
CREATE TABLE IF NOT EXISTS users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    username VARCHAR(255) NOT NULL,
    email VARCHAR(255) NOT NULL UNIQUE,
    password VARCHAR(255) NOT NULL,
    phone VARCHAR(20),
    role ENUM('user', 'admin') DEFAULT 'user',
    profile_image VARCHAR(500),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_email (email),
    INDEX idx_role (role)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Create restaurants table
CREATE TABLE IF NOT EXISTS restaurants (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    description TEXT,
    image VARCHAR(500),
    open_time TIME NOT NULL,
    close_time TIME NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_name (name)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Create bookings table
CREATE TABLE IF NOT EXISTS bookings (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    restaurant_id INT NOT NULL,
    reserve_date DATE NOT NULL,
    reserve_time TIME NOT NULL,
    people_count INT NOT NULL,
    table_type VARCHAR(50),
    status ENUM('pending', 'confirmed', 'cancelled') DEFAULT 'pending',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (restaurant_id) REFERENCES restaurants(id) ON DELETE CASCADE,
    INDEX idx_user_id (user_id),
    INDEX idx_restaurant_id (restaurant_id),
    INDEX idx_status (status),
    INDEX idx_reserve_date (reserve_date)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Insert sample admin user (password: admin123)
INSERT INTO users (username, email, password, role) VALUES
('Admin', 'admin@findfind.com', '$2a$10$YourHashedPasswordHere', 'admin')
ON DUPLICATE KEY UPDATE username=username;

-- Insert sample restaurants
INSERT INTO restaurants (name, description, image, open_time, close_time) VALUES
('The Grill House', 'Premium steakhouse with the finest cuts', 'uploads/restaurant1.jpg', '11:00:00', '23:00:00'),
('Sushi Paradise', 'Authentic Japanese cuisine', 'uploads/restaurant2.jpg', '12:00:00', '22:00:00'),
('Italian Corner', 'Traditional Italian pasta and pizza', 'uploads/restaurant3.jpg', '10:00:00', '23:00:00'),
('Thai Spice', 'Authentic Thai flavors', 'uploads/restaurant4.jpg', '11:00:00', '22:00:00'),
('Seafood Bay', 'Fresh seafood daily', 'uploads/restaurant5.jpg', '12:00:00', '23:00:00')
ON DUPLICATE KEY UPDATE name=name;

-- Verify tables created
SHOW TABLES;

-- Check data
SELECT * FROM users;
SELECT * FROM restaurants;
SELECT * FROM bookings;
