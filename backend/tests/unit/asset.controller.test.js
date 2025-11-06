const {
  getEmployeeAssets,
  getAllAssets,
  createAsset,
  assignAssetToEmployee
} = require('../../src/controllers/asset.controller');

describe('Asset Controller', () => {
  let mockPool;
  let mockExecute;

  beforeEach(() => {
    jest.clearAllMocks();
    mockExecute = jest.fn();
    mockPool = { execute: mockExecute };
  });

  describe('getEmployeeAssets', () => {
    test('should return assets assigned to employee', async () => {
      const mockAssets = [
        {
          Asset_ID: 1,
          Asset_Name: 'Laptop',
          Asset_Type: 'Hardware',
          Serial_Number: 'SN001',
          Manufacturer: 'Dell',
          Model: 'Latitude',
          Status: 'Assigned',
          Location: 'Office',
          Description: 'Work laptop',
          Assignment_ID: 1,
          Assigned_Date: new Date(),
          Return_Date: null,
          Notes: 'Assigned for work'
        }
      ];

      mockExecute.mockResolvedValueOnce([mockAssets]);

      const result = await getEmployeeAssets(mockPool, 1);

      expect(result.success).toBe(true);
      expect(result.userId).toBe(1);
      expect(result.assets).toHaveLength(1);
      expect(result.assets[0].assetName).toBe('Laptop');
    });

    test('should return empty array if no assets assigned', async () => {
      mockExecute.mockResolvedValueOnce([[]]);

      const result = await getEmployeeAssets(mockPool, 1);

      expect(result.success).toBe(true);
      expect(result.assets).toHaveLength(0);
    });

    test('should throw error if user ID is invalid', async () => {
      await expect(getEmployeeAssets(mockPool, null)).rejects.toThrow('Valid user ID is required');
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

      mockExecute.mockResolvedValueOnce([mockAssets]);

      const result = await getAllAssets(mockPool);

      expect(result.success).toBe(true);
      expect(result.assets).toHaveLength(1);
      expect(result.assets[0].assetName).toBe('Laptop');
    });

    test('should return empty array if no assets', async () => {
      mockExecute.mockResolvedValueOnce([[]]);

      const result = await getAllAssets(mockPool);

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

      mockExecute
        .mockResolvedValueOnce([{ insertId: 1 }]) // Insert
        .mockResolvedValueOnce([[mockAsset]]); // Get created

      const result = await createAsset(mockPool, {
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
      await expect(
        createAsset(mockPool, { assetType: 'Hardware' })
      ).rejects.toThrow('Asset name and type are required');
    });
  });

  describe('assignAssetToEmployee', () => {
    test('should assign asset to employee successfully', async () => {
      const mockAsset = { Asset_ID: 1, Status: 'Available' };
      const mockUser = { User_ID: 1 };

      mockExecute
        .mockResolvedValueOnce([[mockAsset]]) // Asset exists
        .mockResolvedValueOnce([[mockUser]]) // User exists
        .mockResolvedValueOnce([{ insertId: 1 }]) // Insert assignment
        .mockResolvedValueOnce([{}]); // Update asset status

      const result = await assignAssetToEmployee(mockPool, 1, 1, 1, 'Test notes');

      expect(result.success).toBe(true);
      expect(result.message).toContain('assigned');
    });

    test('should throw error if asset not found', async () => {
      mockExecute.mockResolvedValueOnce([[]]); // Asset doesn't exist

      await expect(
        assignAssetToEmployee(mockPool, 999, 1, 1, 'Notes')
      ).rejects.toThrow('Asset not found');
    });

    test('should throw error if user not found', async () => {
      const mockAsset = { Asset_ID: 1 };

      mockExecute
        .mockResolvedValueOnce([[mockAsset]])
        .mockResolvedValueOnce([[]]); // User doesn't exist

      await expect(
        assignAssetToEmployee(mockPool, 1, 999, 1, 'Notes')
      ).rejects.toThrow('User not found');
    });
  });
});

