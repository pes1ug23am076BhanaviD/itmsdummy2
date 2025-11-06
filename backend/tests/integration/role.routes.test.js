const request = require('supertest');
const app = require('../../server');
const mysql = require('mysql2/promise');
const { generateToken } = require('../../src/utils/auth');

// Skip integration tests if database is not available
const SKIP_INTEGRATION_TESTS = process.env.SKIP_INTEGRATION_TESTS === 'true' || !process.env.DB_HOST;

const describeTest = SKIP_INTEGRATION_TESTS ? describe.skip : describe;

describeTest('Role Routes Integration Tests', () => {
  let pool;
  let testAdminId;
  let testRoleId;
  let testUserId;
  let adminToken;

  beforeAll(async () => {
    try {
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

      // Get or create test admin
      const [adminRows] = await pool.execute(
        'SELECT Admin_ID FROM Admin WHERE Username = ?',
        ['testadmin']
      );

      if (adminRows.length > 0) {
        testAdminId = adminRows[0].Admin_ID;
      } else {
        // Create test admin
        const { hashPassword } = require('../../src/utils/auth');
        const hashedPassword = await hashPassword('testpassword123');
        const [result] = await pool.execute(
          'INSERT INTO Admin (Username, Email, Password_Hash, Full_Name, Role, Is_Active) VALUES (?, ?, ?, ?, ?, ?)',
          ['testadmin', 'testadmin@example.com', hashedPassword, 'Test Admin', 'Super Admin', 1]
        );
        testAdminId = result.insertId;
      }

      // Generate token for test admin
      adminToken = generateToken(
        { adminId: testAdminId, username: 'testadmin', role: 'Super Admin' },
        process.env.JWT_SECRET || 'your-secret-key-change-in-production',
        '24h'
      );

      // Create test role
      const [roleResult] = await pool.execute(
        'INSERT INTO Role (Role_Name, Description, Permissions, Is_Active) VALUES (?, ?, ?, ?)',
        ['Test Role', 'Test Role Description', JSON.stringify({ test: true }), 1]
      );
      testRoleId = roleResult.insertId;

      // Create test user
      const [userResult] = await pool.execute(
        'INSERT INTO User (Username, Email, Full_Name, Is_Active) VALUES (?, ?, ?, ?)',
        ['testuser', 'testuser@example.com', 'Test User', 1]
      );
      testUserId = userResult.insertId;

    } catch (error) {
      console.warn('Database connection failed:', error.message);
      throw error;
    }
  });

  afterAll(async () => {
    if (!pool) return;

    // Clean up
    if (testUserId) {
      await pool.execute('DELETE FROM User WHERE User_ID = ?', [testUserId]).catch(() => {});
    }
    if (testRoleId) {
      await pool.execute('DELETE FROM Role WHERE Role_ID = ?', [testRoleId]).catch(() => {});
    }
    if (testAdminId) {
      await pool.execute('DELETE FROM Admin WHERE Admin_ID = ?', [testAdminId]).catch(() => {});
    }
    await pool.end().catch(() => {});
  });

  describe('POST /api/roles', () => {
    test('should create a new role', async () => {
      const response = await request(app)
        .post('/api/roles')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          roleName: 'New Role',
          description: 'New Role Description',
          permissions: { manage_users: true }
        });

      expect(response.status).toBe(201);
      expect(response.body.success).toBe(true);
      expect(response.body.role.name).toBe('New Role');
      expect(response.body.role.description).toBe('New Role Description');
      expect(response.body.role.permissions).toEqual({ manage_users: true });

      // Clean up
      await pool.execute('DELETE FROM Role WHERE Role_Name = ?', ['New Role']);
    });

    test('should return 400 if role name is missing', async () => {
      const response = await request(app)
        .post('/api/roles')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          description: 'Description',
          permissions: {}
        });

      expect(response.status).toBe(400);
    });

    test('should return 409 if role already exists', async () => {
      // Create role first
      await pool.execute(
        'INSERT INTO Role (Role_Name, Description, Permissions, Is_Active) VALUES (?, ?, ?, ?)',
        ['Existing Role', 'Description', JSON.stringify({}), 1]
      );

      const response = await request(app)
        .post('/api/roles')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          roleName: 'Existing Role',
          description: 'Description',
          permissions: {}
        });

      expect(response.status).toBe(409);
      expect(response.body.error).toContain('already exists');

      // Clean up
      await pool.execute('DELETE FROM Role WHERE Role_Name = ?', ['Existing Role']);
    });

    test('should return 401 if no token provided', async () => {
      const response = await request(app)
        .post('/api/roles')
        .send({
          roleName: 'Test Role',
          description: 'Description',
          permissions: {}
        });

      expect(response.status).toBe(401);
    });
  });

  describe('GET /api/roles', () => {
    test('should get all active roles', async () => {
      const response = await request(app)
        .get('/api/roles')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(Array.isArray(response.body.roles)).toBe(true);
      expect(response.body.count).toBeGreaterThanOrEqual(0);
    });

    test('should include inactive roles when requested', async () => {
      const response = await request(app)
        .get('/api/roles?includeInactive=true')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
    });
  });

  describe('GET /api/roles/:roleId', () => {
    test('should get role by ID', async () => {
      const response = await request(app)
        .get(`/api/roles/${testRoleId}`)
        .set('Authorization', `Bearer ${adminToken}`);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.role.id).toBe(testRoleId);
      expect(response.body.role.name).toBe('Test Role');
    });

    test('should return 404 if role not found', async () => {
      const response = await request(app)
        .get('/api/roles/99999')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(response.status).toBe(404);
      expect(response.body.error).toBe('Role not found');
    });

    test('should return 400 for invalid role ID', async () => {
      const response = await request(app)
        .get('/api/roles/invalid')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(response.status).toBe(400);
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
      expect(response.body.assignment.userId).toBe(testUserId);
      expect(response.body.assignment.roleId).toBe(testRoleId);
      expect(response.body.assignment.assignedBy).toBe(testAdminId);
    });

    test('should return 400 if userId or roleId is missing', async () => {
      const response = await request(app)
        .post('/api/roles/assign')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          userId: testUserId
        });

      expect(response.status).toBe(400);
    });

    test('should return 404 if user not found', async () => {
      const response = await request(app)
        .post('/api/roles/assign')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          userId: 99999,
          roleId: testRoleId
        });

      expect(response.status).toBe(404);
    });

    test('should return 404 if role not found', async () => {
      const response = await request(app)
        .post('/api/roles/assign')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          userId: testUserId,
          roleId: 99999
        });

      expect(response.status).toBe(404);
    });
  });

  describe('GET /api/roles/user/:userId', () => {
    test('should get all roles assigned to a user', async () => {
      // First assign a role
      await pool.execute(
        'INSERT INTO User_Role (User_ID, Role_ID, Assigned_By, Is_Active) VALUES (?, ?, ?, ?)',
        [testUserId, testRoleId, testAdminId, 1]
      );

      const response = await request(app)
        .get(`/api/roles/user/${testUserId}`)
        .set('Authorization', `Bearer ${adminToken}`);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.userId).toBe(testUserId);
      expect(Array.isArray(response.body.roles)).toBe(true);
      expect(response.body.count).toBeGreaterThanOrEqual(0);
    });

    test('should return empty array if user has no roles', async () => {
      // Create a user with no roles
      const [result] = await pool.execute(
        'INSERT INTO User (Username, Email, Full_Name, Is_Active) VALUES (?, ?, ?, ?)',
        ['norolesuser', 'noroles@example.com', 'No Roles User', 1]
      );
      const userId = result.insertId;

      const response = await request(app)
        .get(`/api/roles/user/${userId}`)
        .set('Authorization', `Bearer ${adminToken}`);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.roles).toHaveLength(0);
      expect(response.body.count).toBe(0);

      // Clean up
      await pool.execute('DELETE FROM User WHERE User_ID = ?', [userId]);
    });
  });

  describe('DELETE /api/roles/assign/:userId/:roleId', () => {
    test('should remove role assignment from user', async () => {
      // First assign a role
      await pool.execute(
        'INSERT INTO User_Role (User_ID, Role_ID, Assigned_By, Is_Active) VALUES (?, ?, ?, ?)',
        [testUserId, testRoleId, testAdminId, 1]
      );

      const response = await request(app)
        .delete(`/api/roles/assign/${testUserId}/${testRoleId}`)
        .set('Authorization', `Bearer ${adminToken}`);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.message).toContain('removed');
    });

    test('should return 404 if assignment not found', async () => {
      const response = await request(app)
        .delete(`/api/roles/assign/${testUserId}/99999`)
        .set('Authorization', `Bearer ${adminToken}`);

      expect(response.status).toBe(404);
      expect(response.body.error).toBe('Role assignment not found');
    });
  });
});

