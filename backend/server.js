const express = require('express');
const mysql = require('mysql2/promise');
const cors = require('cors');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors({
  origin: function (origin, callback) {
    // Allow requests with no origin (like mobile apps or curl requests)
    if (!origin) return callback(null, true);
    
    // In development, allow any localhost port
    if (process.env.NODE_ENV !== 'production') {
      if (origin.startsWith('http://localhost:') || origin.startsWith('http://127.0.0.1:')) {
        return callback(null, true);
      }
    }
    
    // In production, only allow specific origins
    const allowedOrigins = ['http://localhost:3000', 'http://localhost:3002'];
    if (allowedOrigins.indexOf(origin) !== -1) {
      callback(null, true);
    } else {
      callback(new Error('Not allowed by CORS'));
    }
  },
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
    
    // Test the connection
    await pool.execute('SELECT 1');
    
    // Store pool in app locals for use in routes
    app.locals.pool = pool;
    
    // Only log if not in test environment
    if (process.env.NODE_ENV !== 'test') {
      console.log('Database connection pool created and tested');
    }
  } catch (error) {
    // Only log database errors if not in test environment
    if (process.env.NODE_ENV !== 'test') {
      console.error('Database connection error:', error.message);
      console.error('Make sure MySQL is running and .env file has correct credentials');
    }
    
    // Still set pool to null so routes can handle the error gracefully
    app.locals.pool = null;
  }
}

// Initialize database (don't await - let it run in background)
// Routes will check if pool exists before using it
initDatabase();

// Root route
app.get('/', (req, res) => {
  res.json({
    message: 'IT Infrastructure Management System API',
    version: '1.0.0',
    endpoints: {
      health: '/api/health',
      auth: {
        login: 'POST /api/auth/login',
        verify: 'GET /api/auth/verify',
        logout: 'POST /api/auth/logout'
      },
      roles: {
        create: 'POST /api/roles',
        list: 'GET /api/roles',
        get: 'GET /api/roles/:roleId',
        findUserByEmployeeId: 'GET /api/roles/user/employee/:employeeId',
        assign: 'POST /api/roles/assign',
        getUserRoles: 'GET /api/roles/user/:userId',
        remove: 'DELETE /api/roles/assign/:userId/:roleId'
      },
      modules: {
        getAdminModules: 'GET /api/modules/admin',
        getUserModules: 'GET /api/modules/user/:userId'
      },
      employee: {
        register: 'POST /api/employee/register',
        login: 'POST /api/employee/login',
        verify: 'GET /api/employee/verify',
        logout: 'POST /api/employee/logout'
      },
      assets: {
        myAssets: 'GET /api/assets/my-assets',
        list: 'GET /api/assets',
        create: 'POST /api/assets',
        assign: 'POST /api/assets/assign'
      },
      dashboard: 'GET /api/admin/dashboard'
    }
  });
});

// Routes
const authRoutes = require('./src/routes/auth.routes');
app.use('/api/auth', authRoutes);

const roleRoutes = require('./src/routes/role.routes');
app.use('/api/roles', roleRoutes);

const moduleRoutes = require('./src/routes/module.routes');
app.use('/api/modules', moduleRoutes);

const employeeRoutes = require('./src/routes/employee.routes');
app.use('/api/employee', employeeRoutes);

const assetRoutes = require('./src/routes/asset.routes');
app.use('/api/assets', assetRoutes);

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

// Only start server if this file is run directly (not imported for testing)
let server;
if (require.main === module) {
  // This file was run directly (e.g., `node server.js`)
  server = app.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
    console.log(`Environment: ${process.env.NODE_ENV || 'development'}`);
  });
}

module.exports = app; // Export for testing

