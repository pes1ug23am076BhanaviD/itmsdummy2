/**
 * Get assets assigned to an employee
 * @param {Object} pool - MySQL connection pool
 * @param {number} userId - User ID
 * @returns {Promise<Object>} List of assigned assets
 */
async function getEmployeeAssets(pool, userId) {
  if (!userId || typeof userId !== 'number') {
    throw new Error('Valid user ID is required');
  }

  const [rows] = await pool.execute(
    `SELECT 
      a.Asset_ID,
      a.Asset_Name,
      a.Asset_Type,
      a.Serial_Number,
      a.Manufacturer,
      a.Model,
      a.Status,
      a.Location,
      a.Description,
      aa.Assignment_ID,
      aa.Assigned_Date,
      aa.Return_Date,
      aa.Notes
     FROM Asset_Assignment aa
     INNER JOIN Asset a ON aa.Asset_ID = a.Asset_ID
     WHERE aa.User_ID = ? AND aa.Is_Active = 1 AND a.Is_Active = 1
     ORDER BY aa.Assigned_Date DESC`,
    [userId]
  );

  const assets = rows.map(row => ({
    assetId: row.Asset_ID,
    assetName: row.Asset_Name,
    assetType: row.Asset_Type,
    serialNumber: row.Serial_Number,
    manufacturer: row.Manufacturer,
    model: row.Model,
    status: row.Status,
    location: row.Location,
    description: row.Description,
    assignmentId: row.Assignment_ID,
    assignedDate: row.Assigned_Date,
    returnDate: row.Return_Date,
    notes: row.Notes
  }));

  return {
    success: true,
    userId,
    assets,
    count: assets.length
  };
}

/**
 * Get all assets (for admin/IT staff)
 * @param {Object} pool - MySQL connection pool
 * @returns {Promise<Object>} List of all assets
 */
async function getAllAssets(pool) {
  const [rows] = await pool.execute(
    'SELECT Asset_ID, Asset_Name, Asset_Type, Serial_Number, Manufacturer, Model, Status, Location, Description, Created_At FROM Asset WHERE Is_Active = 1 ORDER BY Asset_Name'
  );

  const assets = rows.map(row => ({
    assetId: row.Asset_ID,
    assetName: row.Asset_Name,
    assetType: row.Asset_Type,
    serialNumber: row.Serial_Number,
    manufacturer: row.Manufacturer,
    model: row.Model,
    status: row.Status,
    location: row.Location,
    description: row.Description,
    createdAt: row.Created_At
  }));

  return {
    success: true,
    assets,
    count: assets.length
  };
}

/**
 * Create a new asset
 * @param {Object} pool - MySQL connection pool
 * @param {Object} assetData - Asset data
 * @returns {Promise<Object>} Created asset
 */
async function createAsset(pool, assetData) {
  const { assetName, assetType, serialNumber, manufacturer, model, status, location, description } = assetData;

  if (!assetName || !assetType) {
    throw new Error('Asset name and type are required');
  }

  const [result] = await pool.execute(
    'INSERT INTO Asset (Asset_Name, Asset_Type, Serial_Number, Manufacturer, Model, Status, Location, Description, Is_Active) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
    [assetName, assetType, serialNumber || null, manufacturer || null, model || null, status || 'Available', location || null, description || null, 1]
  );

  const [rows] = await pool.execute(
    'SELECT Asset_ID, Asset_Name, Asset_Type, Serial_Number, Manufacturer, Model, Status, Location, Description FROM Asset WHERE Asset_ID = ?',
    [result.insertId]
  );

  return {
    success: true,
    asset: {
      assetId: rows[0].Asset_ID,
      assetName: rows[0].Asset_Name,
      assetType: rows[0].Asset_Type,
      serialNumber: rows[0].Serial_Number,
      manufacturer: rows[0].Manufacturer,
      model: rows[0].Model,
      status: rows[0].Status,
      location: rows[0].Location,
      description: rows[0].Description
    }
  };
}

/**
 * Assign asset to employee
 * @param {Object} pool - MySQL connection pool
 * @param {number} assetId - Asset ID
 * @param {number} userId - User ID
 * @param {number} assignedBy - Admin ID who is assigning
 * @param {string} notes - Assignment notes
 * @returns {Promise<Object>} Assignment information
 */
async function assignAssetToEmployee(pool, assetId, userId, assignedBy, notes) {
  if (!assetId || typeof assetId !== 'number') {
    throw new Error('Valid asset ID is required');
  }

  if (!userId || typeof userId !== 'number') {
    throw new Error('Valid user ID is required');
  }

  // Check if asset exists
  const [assetRows] = await pool.execute(
    'SELECT Asset_ID, Status FROM Asset WHERE Asset_ID = ? AND Is_Active = 1',
    [assetId]
  );

  if (assetRows.length === 0) {
    throw new Error('Asset not found');
  }

  // Check if user exists
  const [userRows] = await pool.execute(
    'SELECT User_ID FROM User WHERE User_ID = ? AND Is_Active = 1',
    [userId]
  );

  if (userRows.length === 0) {
    throw new Error('User not found');
  }

  // Create assignment
  const [result] = await pool.execute(
    'INSERT INTO Asset_Assignment (Asset_ID, User_ID, Assigned_By, Assigned_Date, Notes, Is_Active) VALUES (?, ?, ?, CURDATE(), ?, ?)',
    [assetId, userId, assignedBy || null, notes || null, 1]
  );

  // Update asset status
  await pool.execute(
    'UPDATE Asset SET Status = ? WHERE Asset_ID = ?',
    ['Assigned', assetId]
  );

  return {
    success: true,
    message: 'Asset assigned successfully',
    assignmentId: result.insertId
  };
}

module.exports = {
  getEmployeeAssets,
  getAllAssets,
  createAsset,
  assignAssetToEmployee
};

