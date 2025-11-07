require('dotenv').config({ path: './backend/.env' });
const request = require('supertest');
const sequelize = require('../../src/db');
const app = require('../../src/app');
const { generateToken, hashPassword, comparePasswords } = require('../../src/utils/auth');

beforeAll(async () => {
  await sequelize.sync({ force: true });
});

afterAll(async () => {
  await sequelize.close();
});

describe('Auth Integration Tests', () => {
  test('should hash and compare passwords correctly', async () => {
    const plain = 'test123';
    const hashed = await hashPassword(plain);
    const result = await comparePasswords(plain, hashed);
    expect(result).toBe(true);
  });

  test('should throw error if payload missing when generating token', () => {
    expect(() => generateToken()).toThrow('Payload and secret are required');
  });

  test('should generate a valid JWT token', () => {
    const token = generateToken({ id: 1, role: 'Admin' });
    expect(typeof token).toBe('string');
  });

  test('should register a new admin', async () => {
    const res = await request(app).post('/api/auth/register').send({
      name: 'Test Admin',
      email: 'admin@example.com',
      password: 'securePass123',
      role: 'Admin',
    });
    expect(res.statusCode).toBe(201);
  });

  test('should login existing admin', async () => {
    const res = await request(app).post('/api/auth/login').send({
      email: 'admin@example.com',
      password: 'securePass123',
    });
    expect(res.statusCode).toBe(200);
    expect(res.body).toHaveProperty('token');
  });
});
