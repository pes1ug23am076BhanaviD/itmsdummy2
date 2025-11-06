const express = require('express');
const router = express.Router();
const { loginAdmin, getCurrentAdmin } = require('../controllers/auth.controller');
const { authenticateToken } = require('../middleware/auth');

/**
 * POST /api/auth/login
 * Login endpoint - authenticates admin user
 */
router.post('/login', async (req, res) => {
  try {
    const { username, password } = req.body;

    if (!username || !password) {
      return res.status(400).json({ error: 'Username and password are required' });
    }

    // Get pool from app locals (set in server.js)
    const pool = req.app.locals.pool;
    if (!pool) {
      return res.status(500).json({ error: 'Database connection not available' });
    }

    const result = await loginAdmin(pool, username, password);
    res.json(result);
  } catch (error) {
    console.error('Login error:', error);
    console.error('Error stack:', error.stack);
    
    if (error.message === 'Invalid username or password') {
      return res.status(401).json({ error: error.message });
    }
    
    // Return more detailed error in development
    const errorMessage = process.env.NODE_ENV === 'production' 
      ? 'Internal server error during login'
      : error.message || 'Internal server error during login';
    
    res.status(500).json({ error: errorMessage });
  }
});

/**
 * GET /api/auth/verify
 * Verify token and get current admin info
 */
router.get('/verify', authenticateToken, async (req, res) => {
  try {
    const pool = req.app.locals.pool;
    if (!pool) {
      return res.status(500).json({ error: 'Database connection not available' });
    }

    const result = await getCurrentAdmin(pool, req.user.adminId);
    res.json(result);
  } catch (error) {
    console.error('Verify error:', error);
    
    if (error.message === 'Admin not found') {
      return res.status(404).json({ error: error.message });
    }
    
    res.status(500).json({ error: 'Error verifying token' });
  }
});

/**
 * POST /api/auth/logout
 * Logout endpoint (client-side token removal)
 */
router.post('/logout', authenticateToken, (req, res) => {
  // In a stateless JWT system, logout is primarily client-side
  // You can optionally blacklist tokens here or track sessions
  res.json({ success: true, message: 'Logged out successfully' });
});

module.exports = router;

