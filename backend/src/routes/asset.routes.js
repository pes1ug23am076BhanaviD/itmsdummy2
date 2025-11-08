const express = require('express');
const router = express.Router();
const { authenticateToken } = require('../middleware/auth');
const { getAssetsForUser } = require('../controllers/asset.controller');

router.get('/my', authenticateToken, async (req, res) => {
  try {
    if (!req.user?.userId) {
      return res.status(403).json({ error: 'User authentication required' });
    }

    const pool = req.app.locals.pool;
    if (!pool) {
      return res.status(500).json({ error: 'Database connection not available' });
    }

    const result = await getAssetsForUser(pool, {
      userId: req.user.userId,
      fullName: req.user.fullName,
      username: req.user.username
    });

    res.json(result);
  } catch (error) {
    console.error('Get assets for user error:', error);
    res.status(500).json({ error: 'Failed to load assigned assets' });
  }
});

module.exports = router;
