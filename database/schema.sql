CREATE DATABASE IF NOT EXISTS it_infrastructure;
USE it_infrastructure;

-- Admin Table
CREATE TABLE IF NOT EXISTS Admin (
    Admin_ID INT PRIMARY KEY AUTO_INCREMENT,
    Username VARCHAR(50) NOT NULL UNIQUE,
    Email VARCHAR(100) NOT NULL UNIQUE,
    Password_Hash VARCHAR(255) NOT NULL,
    Full_Name VARCHAR(100) NOT NULL,
    Role ENUM('Super Admin', 'Admin', 'Operator') DEFAULT 'Admin',
    Is_Active BOOLEAN DEFAULT TRUE,
    Created_At TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    Last_Login TIMESTAMP NULL,
    Updated_At TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- Note: Admin user will be created using the setup-admin.js script
-- This ensures proper password hashing with bcrypt
-- Run: node database/setup-admin.js (from project root)

