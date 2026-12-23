CREATE DATABASE IF NOT EXISTS reuse;
USE reuse;
CREATE TABLE IF NOT EXISTS users (
 user_id INT AUTO_INCREMENT PRIMARY KEY, name VARCHAR(100) NOT NULL,
 email VARCHAR(120) NOT NULL UNIQUE, password VARCHAR(255) NOT NULL,
 role VARCHAR(20) DEFAULT 'student'
);
CREATE TABLE IF NOT EXISTS components (
 component_id INT AUTO_INCREMENT PRIMARY KEY, name VARCHAR(120) NOT NULL,
 category VARCHAR(80) NOT NULL, specifications TEXT, source_project VARCHAR(150),
 quantity INT NOT NULL DEFAULT 0, available_quantity INT NOT NULL DEFAULT 0,
 condition_status VARCHAR(30) DEFAULT 'Not Tested', test_notes TEXT, qr_code TEXT
);
CREATE TABLE IF NOT EXISTS reservations (
 reservation_id INT AUTO_INCREMENT PRIMARY KEY, student_id INT NOT NULL,
 component_id INT NOT NULL, quantity INT NOT NULL, borrow_date DATE NOT NULL,
 return_date DATE NOT NULL, status VARCHAR(30) DEFAULT 'Pending'
);
CREATE TABLE IF NOT EXISTS returns (
 return_id INT AUTO_INCREMENT PRIMARY KEY, reservation_id INT NOT NULL,
 return_date DATETIME, condition_after_return VARCHAR(30), notes TEXT
);
