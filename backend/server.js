const express = require('express');
const mysql = require('mysql2/promise');
const cors = require('cors');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors({
  origin: 'http://localhost:3000',
  credentials: true
}));
app.use(express.json());

// Database connection
const dbConfig = {
  host: process.env.DB_HOST || 'localhost',
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'it_infrastructure'
};

let pool;

async function initDatabase() {
  try {
    pool = mysql.createPool({
      ...dbConfig,
      waitForConnections: true,
      connectionLimit: 10,
      queueLimit: 0
    });
    console.log('Database connection pool created');
    
    // Store pool in app locals for use in routes
    app.locals.pool = pool;
  } catch (error) {
    console.error('Database connection error:', error);
  }
}

// Initialize database
initDatabase();

// Root route
app.get('/', (req, res) => {
  res.json({
    message: 'IT Infrastructure Management System API',
    version: '1.0.0',
    endpoints: {
      health: '/api/health',
      login: 'POST /api/auth/login',
      verify: 'GET /api/auth/verify',
      logout: 'POST /api/auth/logout',
      dashboard: 'GET /api/admin/dashboard'
    }
  });
});

// Routes
const authRoutes = require('./src/routes/auth.routes');
app.use('/api/auth', authRoutes);

// Health check
app.get('/api/health', async (req, res) => {
  try {
    await pool.execute('SELECT 1');
    res.json({ status: 'ok', database: 'connected' });
  } catch (error) {
    res.status(500).json({ status: 'error', database: 'disconnected', error: error.message });
  }
});

// Protected route example
app.get('/api/admin/dashboard', async (req, res) => {
  const { authenticateToken } = require('./src/middleware/auth');
  authenticateToken(req, res, () => {
    res.json({
      message: 'Welcome to the admin dashboard',
      admin: req.user
    });
  });
});

// Start server
app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
  console.log(`Environment: ${process.env.NODE_ENV || 'development'}`);
});

module.exports = app; // Export for testing

