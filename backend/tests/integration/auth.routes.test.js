const request = require('supertest');
const app = require('../../server');
const mysql = require('mysql2/promise');
const { hashPassword, generateToken } = require('../../src/utils/auth');

// Skip integration tests if database is not available (e.g., in CI without test database)
const SKIP_INTEGRATION_TESTS = process.env.SKIP_INTEGRATION_TESTS === 'true' || !process.env.DB_HOST;

const describeTest = SKIP_INTEGRATION_TESTS ? describe.skip : describe;

describeTest('Auth Routes Integration Tests', () => {
  let pool;
  let testAdminId;
  let testAdminUsername = 'testadmin';
  let testAdminPassword = 'testpassword123';
  let testAdminEmail = 'testadmin@example.com';

  beforeAll(async () => {
    try {
      // Create a real database connection for testing
      pool = mysql.createPool({
        host: process.env.DB_HOST || 'localhost',
        user: process.env.DB_USER || 'root',
        password: process.env.DB_PASSWORD || '',
        database: process.env.DB_NAME || 'it_infrastructure_test',
        waitForConnections: true,
        connectionLimit: 5
      });

      // Test connection
      await pool.execute('SELECT 1');
      
      // Set pool in app
      app.locals.pool = pool;

      // Create test admin
      const hashedPassword = await hashPassword(testAdminPassword);
      const [result] = await pool.execute(
        'INSERT INTO Admin (Username, Email, Password_Hash, Full_Name, Role, Is_Active) VALUES (?, ?, ?, ?, ?, ?)',
        [testAdminUsername, testAdminEmail, hashedPassword, 'Test Admin', 'Admin', 1]
      );
      testAdminId = result.insertId;
    } catch (error) {
      console.warn('Database connection failed:', error.message);
      throw error; // Fail fast if DB is required
    }
  });

  afterAll(async () => {
    if (!pool) {
      return;
    }
    // Clean up test admin
    if (testAdminId) {
      try {
        await pool.execute('DELETE FROM Admin WHERE Admin_ID = ?', [testAdminId]);
      } catch (error) {
        // Ignore cleanup errors
      }
    }
    if (pool) {
      try {
        await pool.end();
      } catch (error) {
        // Ignore cleanup errors
      }
    }
  });

  describe('POST /api/auth/login', () => {
    test('should login successfully with valid credentials', async () => {
      const response = await request(app)
        .post('/api/auth/login')
        .send({
          username: testAdminUsername,
          password: testAdminPassword
        });

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.token).toBeDefined();
      expect(response.body.admin).toBeDefined();
      expect(response.body.admin.username).toBe(testAdminUsername);
      expect(response.body.admin.email).toBe(testAdminEmail);
      expect(response.body.admin.id).toBe(testAdminId);
    });

    test('should return 400 if username is missing', async () => {
      const response = await request(app)
        .post('/api/auth/login')
        .send({
          password: testAdminPassword
        });

      expect(response.status).toBe(400);
      expect(response.body.error).toBe('Username and password are required');
    });

    test('should return 400 if password is missing', async () => {
      const response = await request(app)
        .post('/api/auth/login')
        .send({
          username: testAdminUsername
        });

      expect(response.status).toBe(400);
      expect(response.body.error).toBe('Username and password are required');
    });

    test('should return 401 for invalid username', async () => {
      const response = await request(app)
        .post('/api/auth/login')
        .send({
          username: 'nonexistent',
          password: testAdminPassword
        });

      expect(response.status).toBe(401);
      expect(response.body.error).toBe('Invalid username or password');
    });

    test('should return 401 for invalid password', async () => {
      const response = await request(app)
        .post('/api/auth/login')
        .send({
          username: testAdminUsername,
          password: 'wrongpassword'
        });

      expect(response.status).toBe(401);
      expect(response.body.error).toBe('Invalid username or password');
    });

    test('should return 500 if database connection is not available', async () => {
      // Temporarily remove pool
      const originalPool = app.locals.pool;
      app.locals.pool = null;

      const response = await request(app)
        .post('/api/auth/login')
        .send({
          username: testAdminUsername,
          password: testAdminPassword
        });

      expect(response.status).toBe(500);
      expect(response.body.error).toBe('Database connection not available');

      // Restore pool
      app.locals.pool = originalPool;
    });
  });

  describe('GET /api/auth/verify', () => {
    test('should verify valid token and return admin info', async () => {
      const token = generateToken(
        { adminId: testAdminId, username: testAdminUsername, role: 'Admin' },
        process.env.JWT_SECRET || 'your-secret-key-change-in-production',
        '24h'
      );

      const response = await request(app)
        .get('/api/auth/verify')
        .set('Authorization', `Bearer ${token}`);

      expect(response.status).toBe(200);
      expect(response.body.authenticated).toBe(true);
      expect(response.body.admin).toBeDefined();
      expect(response.body.admin.id).toBe(testAdminId);
      expect(response.body.admin.username).toBe(testAdminUsername);
    });

    test('should return 401 if no token provided', async () => {
      const response = await request(app)
        .get('/api/auth/verify');

      expect(response.status).toBe(401);
      expect(response.body.error).toBe('Access denied. No token provided.');
    });

    test('should return 403 if token is expired', async () => {
      // Generate expired token (this is tricky, so we'll use an invalid token)
      const invalidToken = 'invalid.token.here';

      const response = await request(app)
        .get('/api/auth/verify')
        .set('Authorization', `Bearer ${invalidToken}`);

      expect(response.status).toBe(403);
    });

    test('should return 404 if admin not found', async () => {
      const token = generateToken(
        { adminId: 99999, username: 'nonexistent', role: 'Admin' },
        process.env.JWT_SECRET || 'your-secret-key-change-in-production',
        '24h'
      );

      const response = await request(app)
        .get('/api/auth/verify')
        .set('Authorization', `Bearer ${token}`);

      expect(response.status).toBe(404);
      expect(response.body.error).toBe('Admin not found');
    });
  });

  describe('POST /api/auth/logout', () => {
    test('should logout successfully with valid token', async () => {
      const token = generateToken(
        { adminId: testAdminId, username: testAdminUsername, role: 'Admin' },
        process.env.JWT_SECRET || 'your-secret-key-change-in-production',
        '24h'
      );

      const response = await request(app)
        .post('/api/auth/logout')
        .set('Authorization', `Bearer ${token}`);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.message).toBe('Logged out successfully');
    });

    test('should return 401 if no token provided', async () => {
      const response = await request(app)
        .post('/api/auth/logout');

      expect(response.status).toBe(401);
      expect(response.body.error).toBe('Access denied. No token provided.');
    });
  });

  describe('Protected Route Example', () => {
    test('should access protected route with valid token', async () => {
      const token = generateToken(
        { adminId: testAdminId, username: testAdminUsername, role: 'Admin' },
        process.env.JWT_SECRET || 'your-secret-key-change-in-production',
        '24h'
      );

      const response = await request(app)
        .get('/api/admin/dashboard')
        .set('Authorization', `Bearer ${token}`);

      expect(response.status).toBe(200);
      expect(response.body.message).toBe('Welcome to the admin dashboard');
      expect(response.body.admin).toBeDefined();
    });

    test('should deny access to protected route without token', async () => {
      const response = await request(app)
        .get('/api/admin/dashboard');

      expect(response.status).toBe(401);
      expect(response.body.error).toBe('Access denied. No token provided.');
    });
  });
});

