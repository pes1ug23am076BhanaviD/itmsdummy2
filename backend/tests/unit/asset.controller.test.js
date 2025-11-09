const {
  getEmployeeAssets,
  getAllAssets,
  createAsset,
<<<<<<< Updated upstream
  assignAssetToEmployee
=======
  assignAssetToEmployee,
  getAssetsForUser
>>>>>>> Stashed changes
} = require('../../src/controllers/asset.controller');

describe('Asset Controller', () => {
  let mockPool;
  let mockExecute;

  beforeEach(() => {
    jest.clearAllMocks();
<<<<<<< Updated upstream
    mockExecute = jest.fn();
    mockPool = { execute: mockExecute };
=======
    pool = {
      execute: jest.fn()
    };
>>>>>>> Stashed changes
  });

  describe('getEmployeeAssets', () => {
    test('should return assets assigned to employee', async () => {
      const mockAssets = [
        {
<<<<<<< Updated upstream
          Asset_ID: 1,
=======
          Assignment_ID: 1,
          User_ID: 1,
          Asset_ID: 2,
          Assigned_Date: new Date(),
          Return_Date: null,
          Notes: 'Assigned for work',
>>>>>>> Stashed changes
          Asset_Name: 'Laptop',
          Asset_Type: 'Hardware',
          Serial_Number: 'SN001',
          Manufacturer: 'Dell',
          Model: 'Latitude',
          Status: 'Assigned',
          Location: 'Office',
<<<<<<< Updated upstream
          Description: 'Work laptop',
          Assignment_ID: 1,
          Assigned_Date: new Date(),
          Return_Date: null,
          Notes: 'Assigned for work'
        }
      ];

      mockExecute.mockResolvedValueOnce([mockAssets]);

      const result = await getEmployeeAssets(mockPool, 1);
=======
          Description: 'Work laptop'
        }
      ];

      pool.execute.mockResolvedValueOnce([mockAssets]);

      const result = await getEmployeeAssets(pool, 1);
>>>>>>> Stashed changes

      expect(result.success).toBe(true);
      expect(result.userId).toBe(1);
      expect(result.assets).toHaveLength(1);
      expect(result.assets[0].assetName).toBe('Laptop');
    });

    test('should return empty array if no assets assigned', async () => {
<<<<<<< Updated upstream
      mockExecute.mockResolvedValueOnce([[]]);

      const result = await getEmployeeAssets(mockPool, 1);
=======
      pool.execute.mockResolvedValueOnce([[]]);

      const result = await getEmployeeAssets(pool, 1);
>>>>>>> Stashed changes

      expect(result.success).toBe(true);
      expect(result.assets).toHaveLength(0);
    });

    test('should throw error if user ID is invalid', async () => {
<<<<<<< Updated upstream
      await expect(getEmployeeAssets(mockPool, null)).rejects.toThrow('Valid user ID is required');
=======
      await expect(getEmployeeAssets(pool, null)).rejects.toThrow('Valid user ID is required');
>>>>>>> Stashed changes
    });
  });

  describe('getAllAssets', () => {
    test('should return all assets', async () => {
      const mockAssets = [
        {
          Asset_ID: 1,
          Asset_Name: 'Laptop',
          Asset_Type: 'Hardware',
          Serial_Number: 'SN001',
          Manufacturer: 'Dell',
          Model: 'Latitude',
          Status: 'Available',
          Location: 'Office',
          Description: 'Work laptop',
          Created_At: new Date()
        }
      ];

<<<<<<< Updated upstream
      mockExecute.mockResolvedValueOnce([mockAssets]);

      const result = await getAllAssets(mockPool);
=======
      pool.execute.mockResolvedValueOnce([mockAssets]);

      const result = await getAllAssets(pool);
>>>>>>> Stashed changes

      expect(result.success).toBe(true);
      expect(result.assets).toHaveLength(1);
      expect(result.assets[0].assetName).toBe('Laptop');
    });

    test('should return empty array if no assets', async () => {
<<<<<<< Updated upstream
      mockExecute.mockResolvedValueOnce([[]]);

      const result = await getAllAssets(mockPool);
=======
      pool.execute.mockResolvedValueOnce([[]]);

      const result = await getAllAssets(pool);
>>>>>>> Stashed changes

      expect(result.success).toBe(true);
      expect(result.assets).toHaveLength(0);
    });
  });

  describe('createAsset', () => {
    test('should create asset successfully', async () => {
      const mockAsset = {
        Asset_ID: 1,
        Asset_Name: 'Laptop',
        Asset_Type: 'Hardware',
        Serial_Number: 'SN001',
        Manufacturer: 'Dell',
        Model: 'Latitude',
        Status: 'Available',
        Location: 'Office',
        Description: 'Work laptop'
      };

<<<<<<< Updated upstream
      mockExecute
        .mockResolvedValueOnce([{ insertId: 1 }]) // Insert
        .mockResolvedValueOnce([[mockAsset]]); // Get created

      const result = await createAsset(mockPool, {
=======
      pool.execute
        .mockResolvedValueOnce([{ insertId: 1 }])
        .mockResolvedValueOnce([[mockAsset]]);

      const result = await createAsset(pool, {
>>>>>>> Stashed changes
        assetName: 'Laptop',
        assetType: 'Hardware',
        serialNumber: 'SN001',
        manufacturer: 'Dell',
        model: 'Latitude',
        status: 'Available',
        location: 'Office',
        description: 'Work laptop'
      });

      expect(result.success).toBe(true);
      expect(result.asset.assetName).toBe('Laptop');
    });

    test('should throw error if asset name is missing', async () => {
<<<<<<< Updated upstream
      await expect(
        createAsset(mockPool, { assetType: 'Hardware' })
      ).rejects.toThrow('Asset name and type are required');
=======
      await expect(createAsset(pool, { assetType: 'Hardware' })).rejects.toThrow('Asset name and type are required');
>>>>>>> Stashed changes
    });
  });

  describe('assignAssetToEmployee', () => {
    test('should assign asset to employee successfully', async () => {
      const mockAsset = { Asset_ID: 1, Status: 'Available' };
      const mockUser = { User_ID: 1 };

<<<<<<< Updated upstream
      mockExecute
        .mockResolvedValueOnce([[mockAsset]]) // Asset exists
        .mockResolvedValueOnce([[mockUser]]) // User exists
        .mockResolvedValueOnce([{ insertId: 1 }]) // Insert assignment
        .mockResolvedValueOnce([{}]); // Update asset status

      const result = await assignAssetToEmployee(mockPool, 1, 1, 1, 'Test notes');
=======
      pool.execute
        .mockResolvedValueOnce([[mockAsset]])
        .mockResolvedValueOnce([[mockUser]])
        .mockResolvedValueOnce([{ insertId: 1 }])
        .mockResolvedValueOnce([{}]);

      const result = await assignAssetToEmployee(pool, 1, 1, 1, 'Test notes');
>>>>>>> Stashed changes

      expect(result.success).toBe(true);
      expect(result.message).toContain('assigned');
    });

    test('should throw error if asset not found', async () => {
<<<<<<< Updated upstream
      mockExecute.mockResolvedValueOnce([[]]); // Asset doesn't exist

      await expect(
        assignAssetToEmployee(mockPool, 999, 1, 1, 'Notes')
      ).rejects.toThrow('Asset not found');
=======
      pool.execute.mockResolvedValueOnce([[]]);

      await expect(assignAssetToEmployee(pool, 999, 1, 1, 'Notes')).rejects.toThrow('Asset not found');
>>>>>>> Stashed changes
    });

    test('should throw error if user not found', async () => {
      const mockAsset = { Asset_ID: 1 };

<<<<<<< Updated upstream
      mockExecute
        .mockResolvedValueOnce([[mockAsset]])
        .mockResolvedValueOnce([[]]); // User doesn't exist

      await expect(
        assignAssetToEmployee(mockPool, 1, 999, 1, 'Notes')
      ).rejects.toThrow('User not found');
=======
      pool.execute
        .mockResolvedValueOnce([[mockAsset]])
        .mockResolvedValueOnce([[]]);

      await expect(assignAssetToEmployee(pool, 1, 999, 1, 'Notes')).rejects.toThrow('User not found');
    });
  });

  describe('getAssetsForUser', () => {
    test('should fetch assigned assets for a user', async () => {
      const mockEmployeeAssets = {
        success: true,
        userId: 5,
        assets: [
          {
            assetId: 2,
            assetName: 'Laptop',
            assetType: 'Hardware',
            serialNumber: 'SN-123',
            manufacturer: 'Brand',
            model: 'Model',
            status: 'active',
            location: 'Office',
            description: 'Issued laptop',
            assignmentId: 10,
            assignedDate: new Date(),
            returnDate: null,
            notes: 'notes'
          }
        ],
        count: 1
      };

      const spy = jest.spyOn(require('../../src/controllers/asset.controller'), 'getEmployeeAssets');
      spy.mockResolvedValueOnce(mockEmployeeAssets);

      const result = await getAssetsForUser(pool, {
        userId: 5,
        fullName: 'Employee User',
        username: 'employee'
      });

      expect(spy).toHaveBeenCalledWith(pool, 5);
      expect(result.success).toBe(true);
      expect(result.count).toBe(1);
      expect(result.assets).toEqual(mockEmployeeAssets.assets);

      spy.mockRestore();
    });

    test('should throw error when userId is missing', async () => {
      await expect(getAssetsForUser(pool, { userId: null })).rejects.toThrow('Valid user identifier is required');
>>>>>>> Stashed changes
    });
  });
});

