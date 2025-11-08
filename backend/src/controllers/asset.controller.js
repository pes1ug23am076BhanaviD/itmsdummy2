const ASSIGNED_ASSET_FIELDS = `
  Asset_ID AS id,
  Name AS name,
  Serial_Number AS serialNumber,
  Status AS status,
  Assigned_User_ID AS assignedUserId,
  Assigned_User_Name AS assignedUserName,
  Purchase_Date AS purchaseDate
`;

async function getAssetsForUser(pool, { userId, fullName, username }) {
  if (!pool) {
    throw new Error('Database connection not available');
  }

  if (!userId) {
    throw new Error('Valid user identifier is required');
  }

  const nameFallback = fullName || null;
  const usernameFallback = username || null;

  const [rows] = await pool.execute(
    `SELECT ${ASSIGNED_ASSET_FIELDS}
     FROM Asset
     WHERE (Assigned_User_ID = ?)
        OR (Assigned_User_Name IS NOT NULL AND Assigned_User_Name = ?)
        OR (Assigned_User_Login IS NOT NULL AND Assigned_User_Login = ?)
     ORDER BY Name ASC`,
    [userId, nameFallback, usernameFallback]
  );

  return {
    success: true,
    count: rows.length,
    assets: rows
  };
}

module.exports = {
  getAssetsForUser
};
