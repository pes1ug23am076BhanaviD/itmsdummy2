require('dotenv').config({ path: './backend/.env' });
const request = require('supertest');
const app = require('../../server');
const mysql = require('mysql2/promise');

describe('Dashboard API Performance', () => {
  let pool;
  beforeAll(async () => {
    pool = mysql.createPool({
      host: process.env.DB_HOST || 'localhost',
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD || '',
      database: process.env.DB_NAME || 'it_infrastructure_test',
      waitForConnections: true,
      connectionLimit: 5
    });
    app.locals.pool = pool;

    // Create a dummy Asset table for testing
    await pool.execute(`
      CREATE TABLE IF NOT EXISTS Asset (
        Asset_ID INT PRIMARY KEY AUTO_INCREMENT,
        Name VARCHAR(255),
        Status VARCHAR(255)
      );
    `);
  });

  afterAll(async () => {
    if (app.locals.pool) {
      await app.locals.pool.execute('DROP TABLE IF EXISTS Asset');
      await app.locals.pool.end();
      app.locals.pool = null;
    }
  });

  test('should respond within 5 seconds', async () => {
    const start = Date.now();
    const res = await request(app).get('/api/dashboard/assets');
    const duration = Date.now() - start;

    expect(res.status).toBe(200);
    expect(duration).toBeLessThanOrEqual(5000); // 5 seconds
  });
});
