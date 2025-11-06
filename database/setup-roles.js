const mysql = require('mysql2/promise');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../backend/.env') });

async function setupRoles() {
  let connection;

  try {
    connection = await mysql.createConnection({
      host: process.env.DB_HOST || 'localhost',
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD || '',
      database: process.env.DB_NAME || 'it_infrastructure',
      multipleStatements: true
    });

    console.log('Connected to database');

    // Default roles
    const defaultRoles = [
      {
        name: 'Admin',
        description: 'Full system administration access',
        permissions: { manage_users: true, manage_roles: true, manage_infrastructure: true }
      },
      {
        name: 'IT Staff',
        description: 'IT infrastructure management permissions',
        permissions: { manage_infrastructure: true, view_reports: true }
      },
      {
        name: 'Employee',
        description: 'Basic employee access',
        permissions: {}
      }
    ];

    // Insert or update roles
    for (const role of defaultRoles) {
      const [existing] = await connection.execute(
        'SELECT Role_ID FROM Role WHERE Role_Name = ?',
        [role.name]
      );

      if (existing.length > 0) {
        console.log(`Role "${role.name}" already exists. Updating...`);
        await connection.execute(
          'UPDATE Role SET Description = ?, Permissions = ?, Is_Active = 1 WHERE Role_Name = ?',
          [role.description, JSON.stringify(role.permissions), role.name]
        );
      } else {
        await connection.execute(
          'INSERT INTO Role (Role_Name, Description, Permissions, Is_Active) VALUES (?, ?, ?, ?)',
          [role.name, role.description, JSON.stringify(role.permissions), 1]
        );
        console.log(`Role "${role.name}" created successfully!`);
      }
    }

    console.log('\n✅ Default roles setup completed!');

  } catch (error) {
    console.error('Error setting up roles:', error.message);
    process.exit(1);
  } finally {
    if (connection) {
      await connection.end();
    }
  }
}

setupRoles();
