require('dotenv').config({ path: './backend/.env' });
const request = require('supertest');
const app = require('../../server');
const mysql = require('mysql2/promise');
const { hashPassword, generateToken } = require('../../src/utils/auth');

const SKIP_INTEGRATION_TESTS = process.env.SKIP_INTEGRATION_TESTS === 'true' || !process.env.DB_HOST;
const describeTest = SKIP_INTEGRATION_TESTS ? describe.skip : describe;

describeTest('Role Routes Integration Tests', () => {
  let pool;
  let testAdminId;
  let testRoleId;
  let testUserId;
  let adminToken;

  beforeAll(async () => {
    pool = mysql.createPool({
      host: process.env.DB_HOST || 'localhost',
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD || '',
      database: process.env.DB_NAME || 'it_infrastructure_test',
      waitForConnections: true,
      connectionLimit: 5
    });

    await pool.execute('SELECT 1');
    app.locals.pool = pool;

    // Create/get test admin
    const [rows] = await pool.execute('SELECT Admin_ID FROM Admin WHERE Username = ?', ['testadmin']);
    if (rows.length > 0) {
      testAdminId = rows[0].Admin_ID;
    } else {
      const hashedPassword = await hashPassword('testpassword123');
      const [res] = await pool.execute(
        'INSERT INTO Admin (Username, Email, Password_Hash, Full_Name, Role, Is_Active) VALUES (?, ?, ?, ?, ?, ?)',
        ['testadmin', 'testadmin@example.com', hashedPassword, 'Test Admin', 'Super Admin', 1]
      );
      testAdminId = res.insertId;
    }

    adminToken = generateToken(
      { adminId: testAdminId, username: 'testadmin', role: 'Super Admin' },
      process.env.JWT_SECRET || 'your-secret-key-change-in-production',
      '24h'
    );

    // Create test role
    const [roleRes] = await pool.execute(
      'INSERT INTO Role (Role_Name, Description, Permissions, Is_Active) VALUES (?, ?, ?, ?)',
      ['Test Role', 'Test Role Description', JSON.stringify({ test: true }), 1]
    );
    testRoleId = roleRes.insertId;

    // Create test user
    const [userRes] = await pool.execute(
      'INSERT INTO User (Username, Email, Full_Name, Is_Active) VALUES (?, ?, ?, ?)',
      ['testuser', 'testuser@example.com', 'Test User', 1]
    );
    testUserId = userRes.insertId;
  });

  afterAll(async () => {
    if (!pool) return;

    try {
      if (testUserId) await pool.execute('DELETE FROM User WHERE User_ID = ?', [testUserId]);
      if (testRoleId) await pool.execute('DELETE FROM Role WHERE Role_ID = ?', [testRoleId]);
      if (testAdminId) await pool.execute('DELETE FROM Admin WHERE Admin_ID = ?', [testAdminId]);
    } catch (err) {
      console.warn('Cleanup failed:', err.message);
    }

    try {
      await pool.end();
      app.locals.pool = null;
    } catch (err) {
      console.warn('Error closing pool:', err.message);
    }
  });

  describe('POST /api/roles', () => {
    test('should create new role', async () => {
      const response = await request(app)
        .post('/api/roles')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ roleName: 'New Role', description: 'New Desc', permissions: { manage_users: true } });

      expect(response.status).toBe(201);
      expect(response.body.role.name).toBe('New Role');

      await pool.execute('DELETE FROM Role WHERE Role_Name = ?', ['New Role']);
    });

    test('should return 400 if roleName missing', async () => {
      const response = await request(app)
        .post('/api/roles')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ description: 'Desc', permissions: {} });

      expect(response.status).toBe(400);
    });

    test('should return 401 if no token', async () => {
      const response = await request(app)
        .post('/api/roles')
        .send({ roleName: 'Test Role', description: 'Desc', permissions: {} });

      expect(response.status).toBe(401);
    });
  });

  describe('GET /api/roles', () => {
    test('should fetch all roles', async () => {
      const response = await request(app)
        .get('/api/roles')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(response.status).toBe(200);
      expect(Array.isArray(response.body.roles)).toBe(true);
    });
  });

  describe('POST /api/roles/assign', () => {
    test('should assign role to user', async () => {
      const response = await request(app)
        .post('/api/roles/assign')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          userId: testUserId,
          roleId: testRoleId
        });

      expect(response.status).toBe(201);
      expect(response.body.success).toBe(true);
    });

    test('should return 400 if userId or roleId is missing', async () => {
      const response = await request(app)
        .post('/api/roles/assign')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ userId: testUserId });

      expect(response.status).toBe(400);
    });
  });

  describe('GET /api/roles/user/:userId', () => {
    test('should get user roles', async () => {
      const response = await request(app)
        .get(`/api/roles/user/${testUserId}`)
        .set('Authorization', `Bearer ${adminToken}`);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
    });
  });
});
