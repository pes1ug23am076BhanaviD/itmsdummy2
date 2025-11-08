const { getAssetsForUser } = require('../../src/controllers/asset.controller');

describe('Asset Controller', () => {
  let pool;

  beforeEach(() => {
    pool = {
      execute: jest.fn()
    };
  });

  test('should fetch assigned assets for a user', async () => {
    const mockAssets = [
      {
        id: 1,
        name: 'Laptop',
        serialNumber: 'SN-123',
        status: 'active',
        assignedUserId: 5,
        assignedUserName: 'Employee User',
        purchaseDate: null
      }
    ];

    pool.execute.mockResolvedValueOnce([mockAssets]);

    const result = await getAssetsForUser(pool, {
      userId: 5,
      fullName: 'Employee User',
      username: 'employee'
    });

    expect(pool.execute).toHaveBeenCalledWith(expect.any(String), [5, 'Employee User', 'employee']);
    expect(result.success).toBe(true);
    expect(result.count).toBe(1);
    expect(result.assets).toEqual(mockAssets);
  });

  test('should throw error when userId is missing', async () => {
    await expect(getAssetsForUser(pool, { userId: null })).rejects.toThrow('Valid user identifier is required');
  });
});
