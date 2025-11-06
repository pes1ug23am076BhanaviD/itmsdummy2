const express = require('express');
const router = express.Router();
const { authenticateToken } = require('../middleware/auth');
const {
  createRole,
  getAllRoles,
  getRoleById,
  assignRoleToUser,
  getUserRoles,
  removeRoleFromUser
} = require('../controllers/role.controller');

/**
 * POST /api/roles
 * Create a new role (Admin only)
 */
router.post('/', authenticateToken, async (req, res) => {
  try {
    const { roleName, description, permissions } = req.body;
    const pool = req.app.locals.pool;

    if (!pool) {
      return res.status(500).json({ error: 'Database connection not available' });
    }

    const result = await createRole(pool, roleName, description, permissions);
    res.status(201).json(result);
  } catch (error) {
    console.error('Create role error:', error);

    if (error.message.includes('already exists')) {
      return res.status(409).json({ error: error.message });
    }

    if (error.message.includes('required') || error.message.includes('must be')) {
      return res.status(400).json({ error: error.message });
    }

    res.status(500).json({ error: 'Internal server error creating role' });
  }
});

/**
 * GET /api/roles
 * Get all roles
 */
router.get('/', authenticateToken, async (req, res) => {
  try {
    const includeInactive = req.query.includeInactive === 'true';
    const pool = req.app.locals.pool;

    if (!pool) {
      return res.status(500).json({ error: 'Database connection not available' });
    }

    const result = await getAllRoles(pool, includeInactive);
    res.json(result);
  } catch (error) {
    console.error('Get roles error:', error);
    res.status(500).json({ error: 'Internal server error fetching roles' });
  }
});

/**
 * GET /api/roles/:roleId
 * Get a single role by ID
 */
router.get('/:roleId', authenticateToken, async (req, res) => {
  try {
    const roleId = parseInt(req.params.roleId);
    const pool = req.app.locals.pool;

    if (!pool) {
      return res.status(500).json({ error: 'Database connection not available' });
    }

    if (isNaN(roleId)) {
      return res.status(400).json({ error: 'Invalid role ID' });
    }

    const result = await getRoleById(pool, roleId);
    res.json(result);
  } catch (error) {
    console.error('Get role error:', error);

    if (error.message === 'Role not found') {
      return res.status(404).json({ error: error.message });
    }

    res.status(500).json({ error: 'Internal server error fetching role' });
  }
});

/**
 * POST /api/roles/assign
 * Assign a role to a user (Admin only)
 */
router.post('/assign', authenticateToken, async (req, res) => {
  try {
    const { userId, roleId } = req.body;
    const pool = req.app.locals.pool;

    if (!pool) {
      return res.status(500).json({ error: 'Database connection not available' });
    }

    if (!userId || !roleId) {
      return res.status(400).json({ error: 'User ID and Role ID are required' });
    }

    const assignedBy = req.user.adminId;
    const result = await assignRoleToUser(pool, parseInt(userId), parseInt(roleId), assignedBy);
    res.status(201).json(result);
  } catch (error) {
    console.error('Assign role error:', error);

    if (error.message.includes('not found') || error.message.includes('inactive')) {
      return res.status(404).json({ error: error.message });
    }

    if (error.message.includes('required')) {
      return res.status(400).json({ error: error.message });
    }

    res.status(500).json({ error: 'Internal server error assigning role' });
  }
});

/**
 * GET /api/roles/user/:userId
 * Get all roles assigned to a user
 */
router.get('/user/:userId', authenticateToken, async (req, res) => {
  try {
    const userId = parseInt(req.params.userId);
    const pool = req.app.locals.pool;

    if (!pool) {
      return res.status(500).json({ error: 'Database connection not available' });
    }

    if (isNaN(userId)) {
      return res.status(400).json({ error: 'Invalid user ID' });
    }

    const result = await getUserRoles(pool, userId);
    res.json(result);
  } catch (error) {
    console.error('Get user roles error:', error);

    if (error.message.includes('required')) {
      return res.status(400).json({ error: error.message });
    }

    res.status(500).json({ error: 'Internal server error fetching user roles' });
  }
});

/**
 * DELETE /api/roles/assign/:userId/:roleId
 * Remove a role assignment from a user (Admin only)
 */
router.delete('/assign/:userId/:roleId', authenticateToken, async (req, res) => {
  try {
    const userId = parseInt(req.params.userId);
    const roleId = parseInt(req.params.roleId);
    const pool = req.app.locals.pool;

    if (!pool) {
      return res.status(500).json({ error: 'Database connection not available' });
    }

    if (isNaN(userId) || isNaN(roleId)) {
      return res.status(400).json({ error: 'Invalid user ID or role ID' });
    }

    const result = await removeRoleFromUser(pool, userId, roleId);
    res.json(result);
  } catch (error) {
    console.error('Remove role error:', error);

    if (error.message === 'Role assignment not found') {
      return res.status(404).json({ error: error.message });
    }

    if (error.message.includes('required')) {
      return res.status(400).json({ error: error.message });
    }

    res.status(500).json({ error: 'Internal server error removing role' });
  }
});

module.exports = router;

