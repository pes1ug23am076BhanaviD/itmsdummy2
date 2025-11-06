/**
 * Create a new role
 */
async function createRole(pool, roleName, description, permissions = {}) {
  if (!roleName || typeof roleName !== 'string' || roleName.trim().length === 0) {
    throw new Error('Role name is required');
  }

  if (roleName.length > 50) {
    throw new Error('Role name must be 50 characters or less');
  }

  // Check if role exists
  const [existing] = await pool.execute(
    'SELECT Role_ID FROM Role WHERE Role_Name = ?',
    [roleName.trim()]
  );

  if (existing.length > 0) {
    throw new Error('Role already exists');
  }

  // Create role
  const [result] = await pool.execute(
    'INSERT INTO Role (Role_Name, Description, Permissions, Is_Active) VALUES (?, ?, ?, ?)',
    [roleName.trim(), description || null, JSON.stringify(permissions), 1]
  );

  // Get created role
  const [rows] = await pool.execute(
    'SELECT Role_ID, Role_Name, Description, Permissions, Is_Active, Created_At FROM Role WHERE Role_ID = ?',
    [result.insertId]
  );

  return {
    success: true,
    role: {
      id: rows[0].Role_ID,
      name: rows[0].Role_Name,
      description: rows[0].Description,
      permissions: typeof rows[0].Permissions === 'string' 
        ? JSON.parse(rows[0].Permissions) 
        : rows[0].Permissions,
      isActive: rows[0].Is_Active,
      createdAt: rows[0].Created_At
    }
  };
}

/**
 * Get all roles
 */
async function getAllRoles(pool, includeInactive = false) {
  let query = 'SELECT Role_ID, Role_Name, Description, Permissions, Is_Active, Created_At FROM Role';
  if (!includeInactive) {
    query += ' WHERE Is_Active = 1';
  }
  query += ' ORDER BY Role_Name';

  const [rows] = await pool.execute(query);

  const roles = rows.map(row => ({
    id: row.Role_ID,
    name: row.Role_Name,
    description: row.Description,
    permissions: typeof row.Permissions === 'string' 
      ? JSON.parse(row.Permissions) 
      : row.Permissions,
    isActive: row.Is_Active,
    createdAt: row.Created_At
  }));

  return {
    success: true,
    roles,
    count: roles.length
  };
}

/**
 * Get role by ID
 */
async function getRoleById(pool, roleId) {
  if (!roleId || typeof roleId !== 'number') {
    throw new Error('Valid role ID is required');
  }

  const [rows] = await pool.execute(
    'SELECT Role_ID, Role_Name, Description, Permissions, Is_Active, Created_At FROM Role WHERE Role_ID = ?',
    [roleId]
  );

  if (rows.length === 0) {
    throw new Error('Role not found');
  }

  return {
    success: true,
    role: {
      id: rows[0].Role_ID,
      name: rows[0].Role_Name,
      description: rows[0].Description,
      permissions: typeof rows[0].Permissions === 'string' 
        ? JSON.parse(rows[0].Permissions) 
        : rows[0].Permissions,
      isActive: rows[0].Is_Active,
      createdAt: rows[0].Created_At
    }
  };
}

/**
 * Assign role to user
 */
async function assignRoleToUser(pool, userId, roleId, assignedBy) {
  if (!userId || typeof userId !== 'number') {
    throw new Error('Valid user ID is required');
  }

  if (!roleId || typeof roleId !== 'number') {
    throw new Error('Valid role ID is required');
  }

  if (!assignedBy || typeof assignedBy !== 'number') {
    throw new Error('Valid admin ID is required');
  }

  // Check user exists
  const [userRows] = await pool.execute(
    'SELECT User_ID FROM User WHERE User_ID = ? AND Is_Active = 1',
    [userId]
  );

  if (userRows.length === 0) {
    throw new Error('User not found');
  }

  // Check role exists
  const [roleRows] = await pool.execute(
    'SELECT Role_ID FROM Role WHERE Role_ID = ? AND Is_Active = 1',
    [roleId]
  );

  if (roleRows.length === 0) {
    throw new Error('Role not found');
  }

  // Check if already assigned
  const [existing] = await pool.execute(
    'SELECT User_Role_ID FROM User_Role WHERE User_ID = ? AND Role_ID = ?',
    [userId, roleId]
  );

  if (existing.length > 0) {
    // Update existing
    await pool.execute(
      'UPDATE User_Role SET Is_Active = 1, Assigned_By = ?, Assigned_At = NOW() WHERE User_ID = ? AND Role_ID = ?',
      [assignedBy, userId, roleId]
    );
    return { success: true, message: 'Role assignment updated' };
  }

  // Create new assignment
  await pool.execute(
    'INSERT INTO User_Role (User_ID, Role_ID, Assigned_By, Is_Active) VALUES (?, ?, ?, ?)',
    [userId, roleId, assignedBy, 1]
  );

  return { success: true, message: 'Role assigned successfully' };
}

/**
 * Get user roles
 */
async function getUserRoles(pool, userId) {
  if (!userId || typeof userId !== 'number') {
    throw new Error('Valid user ID is required');
  }

  const [rows] = await pool.execute(
    `SELECT ur.Role_ID, r.Role_Name, r.Description, r.Permissions
     FROM User_Role ur
     INNER JOIN Role r ON ur.Role_ID = r.Role_ID
     WHERE ur.User_ID = ? AND ur.Is_Active = 1 AND r.Is_Active = 1`,
    [userId]
  );

  const roles = rows.map(row => ({
    roleId: row.Role_ID,
    roleName: row.Role_Name,
    description: row.Description,
    permissions: typeof row.Permissions === 'string' 
      ? JSON.parse(row.Permissions) 
      : row.Permissions
  }));

  return {
    success: true,
    userId,
    roles,
    count: roles.length
  };
}

/**
 * Remove role from user
 */
async function removeRoleFromUser(pool, userId, roleId) {
  if (!userId || typeof userId !== 'number') {
    throw new Error('Valid user ID is required');
  }

  if (!roleId || typeof roleId !== 'number') {
    throw new Error('Valid role ID is required');
  }

  const [existing] = await pool.execute(
    'SELECT User_Role_ID FROM User_Role WHERE User_ID = ? AND Role_ID = ? AND Is_Active = 1',
    [userId, roleId]
  );

  if (existing.length === 0) {
    throw new Error('Role assignment not found');
  }

  await pool.execute(
    'UPDATE User_Role SET Is_Active = 0 WHERE User_ID = ? AND Role_ID = ?',
    [userId, roleId]
  );

  return { success: true, message: 'Role removed successfully' };
}

module.exports = {
  createRole,
  getAllRoles,
  getRoleById,
  assignRoleToUser,
  getUserRoles,
  removeRoleFromUser
};
