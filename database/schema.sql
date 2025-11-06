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

-- Role Table - Stores available roles in the system
CREATE TABLE IF NOT EXISTS Role (
    Role_ID INT PRIMARY KEY AUTO_INCREMENT,
    Role_Name VARCHAR(50) NOT NULL UNIQUE,
    Description TEXT,
    Permissions JSON,
    Is_Active BOOLEAN DEFAULT TRUE,
    Created_At TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    Updated_At TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- User Table - Stores all users (Admin, IT Staff, Employee)
CREATE TABLE IF NOT EXISTS User (
    User_ID INT PRIMARY KEY AUTO_INCREMENT,
    Username VARCHAR(50) NOT NULL UNIQUE,
    Email VARCHAR(100) NOT NULL UNIQUE,
    Password_Hash VARCHAR(255),
    Full_Name VARCHAR(100) NOT NULL,
    Employee_ID VARCHAR(50) UNIQUE,
    Department VARCHAR(100),
    Is_Active BOOLEAN DEFAULT TRUE,
    Created_At TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    Last_Login TIMESTAMP NULL,
    Updated_At TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- User_Role Table - Many-to-many relationship between Users and Roles
CREATE TABLE IF NOT EXISTS User_Role (
    User_Role_ID INT PRIMARY KEY AUTO_INCREMENT,
    User_ID INT NOT NULL,
    Role_ID INT NOT NULL,
    Assigned_By INT,
    Assigned_At TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    Is_Active BOOLEAN DEFAULT TRUE,
    FOREIGN KEY (User_ID) REFERENCES User(User_ID) ON DELETE CASCADE,
    FOREIGN KEY (Role_ID) REFERENCES Role(Role_ID) ON DELETE CASCADE,
    FOREIGN KEY (Assigned_By) REFERENCES Admin(Admin_ID) ON DELETE SET NULL,
    UNIQUE KEY unique_user_role (User_ID, Role_ID)
);

-- Asset Table - Stores IT assets (hardware, software, etc.)
CREATE TABLE IF NOT EXISTS Asset (
    Asset_ID INT PRIMARY KEY AUTO_INCREMENT,
    Asset_Name VARCHAR(100) NOT NULL,
    Asset_Type ENUM('Hardware', 'Software', 'License', 'Other') NOT NULL,
    Serial_Number VARCHAR(100) UNIQUE,
    Manufacturer VARCHAR(100),
    Model VARCHAR(100),
    Purchase_Date DATE,
    Purchase_Cost DECIMAL(10, 2),
    Status ENUM('Available', 'Assigned', 'Maintenance', 'Retired') DEFAULT 'Available',
    Location VARCHAR(100),
    Description TEXT,
    Is_Active BOOLEAN DEFAULT TRUE,
    Created_At TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    Updated_At TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- Asset_Assignment Table - Links assets to employees
CREATE TABLE IF NOT EXISTS Asset_Assignment (
    Assignment_ID INT PRIMARY KEY AUTO_INCREMENT,
    Asset_ID INT NOT NULL,
    User_ID INT NOT NULL,
    Assigned_By INT,
    Assigned_Date DATE NOT NULL,
    Return_Date DATE NULL,
    Notes TEXT,
    Is_Active BOOLEAN DEFAULT TRUE,
    Created_At TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    Updated_At TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (Asset_ID) REFERENCES Asset(Asset_ID) ON DELETE CASCADE,
    FOREIGN KEY (User_ID) REFERENCES User(User_ID) ON DELETE CASCADE,
    FOREIGN KEY (Assigned_By) REFERENCES Admin(Admin_ID) ON DELETE SET NULL
);

-- Note: Admin user will be created using the setup-admin.js script
-- This ensures proper password hashing with bcrypt
-- Run: node database/setup-admin.js (from project root)

