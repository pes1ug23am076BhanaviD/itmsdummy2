const {
  createRole,
  getAllRoles,
  getRoleById,
  assignRoleToUser,
  getUserRoles,
  removeRoleFromUser
} = require('../../src/controllers/role.controller');
const mysql = require('mysql2/promise');

describe('Role Controller', () => {
  let mockPool;
  let mockExecute;

  beforeEach(() => {
    jest.clearAllMocks();
    
    mockExecute = jest.fn();
    mockPool = {
      execute: mockExecute
    };
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  describe('createRole', () => {
    test('should create a new role successfully', async () => {
      const mockRole = {
        Role_ID: 1,
        Role_Name: 'Test Role',
        Description: 'Test Description',
        Permissions: JSON.stringify({ manage_users: true }),
        Is_Active: 1,
        Created_At: new Date()
      };

      mockExecute
        .mockResolvedValueOnce([[]]) // Check existing role (empty - doesn't exist)
        .mockResolvedValueOnce([{ insertId: 1 }]) // Insert role
        .mockResolvedValueOnce([[mockRole]]); // Get created role

      const result = await createRole(
        mockPool,
        'Test Role',
        'Test Description',
        { manage_users: true }
      );

      expect(result.success).toBe(true);
      expect(result.role.name).toBe('Test Role');
      expect(result.role.description).toBe('Test Description');
      expect(result.role.permissions).toEqual({ manage_users: true });
      expect(mockExecute).toHaveBeenCalledTimes(3);
    });

    test('should throw error if role name is missing', async () => {
      await expect(createRole(mockPool, '', 'Description', {})).rejects.toThrow('Role name is required');
      await expect(createRole(mockPool, null, 'Description', {})).rejects.toThrow('Role name is required');
      await expect(createRole(mockPool, undefined, 'Description', {})).rejects.toThrow('Role name is required');
    });

    test('should throw error if role name is too long', async () => {
      const longName = 'a'.repeat(51);
      await expect(createRole(mockPool, longName, 'Description', {})).rejects.toThrow('Role name must be 50 characters or less');
    });

    test('should throw error if role already exists', async () => {
      mockExecute.mockResolvedValueOnce([[{ Role_ID: 1 }]]); // Role exists

      await expect(createRole(mockPool, 'Existing Role', 'Description', {})).rejects.toThrow('Role with this name already exists');
    });

    test('should throw error if permissions is not an object', async () => {
      mockExecute.mockResolvedValueOnce([[]]); // Role doesn't exist

      await expect(createRole(mockPool, 'Test Role', 'Description', [])).rejects.toThrow('Permissions must be an object');
      await expect(createRole(mockPool, 'Test Role', 'Description', null)).rejects.toThrow('Permissions must be an object');
    });

    test('should trim role name whitespace', async () => {
      const mockRole = {
        Role_ID: 1,
        Role_Name: 'Test Role',
        Description: 'Test Description',
        Permissions: JSON.stringify({}),
        Is_Active: 1,
        Created_At: new Date()
      };

      mockExecute
        .mockResolvedValueOnce([[]])
        .mockResolvedValueOnce([{ insertId: 1 }])
        .mockResolvedValueOnce([[mockRole]]);

      await createRole(mockPool, '  Test Role  ', 'Test Description', {});

      expect(mockExecute).toHaveBeenCalledWith(
        expect.stringContaining('SELECT Role_ID FROM Role WHERE Role_Name = ?'),
        ['Test Role']
      );
    });
  });

  describe('getAllRoles', () => {
    test('should return all active roles', async () => {
      const mockRoles = [
        {
          Role_ID: 1,
          Role_Name: 'Admin',
          Description: 'Admin role',
          Permissions: JSON.stringify({ manage_users: true }),
          Is_Active: 1,
          Created_At: new Date()
        },
        {
          Role_ID: 2,
          Role_Name: 'IT Staff',
          Description: 'IT Staff role',
          Permissions: JSON.stringify({ manage_infrastructure: true }),
          Is_Active: 1,
          Created_At: new Date()
        }
      ];

      mockExecute.mockResolvedValueOnce([mockRoles]);

      const result = await getAllRoles(mockPool, false);

      expect(result.success).toBe(true);
      expect(result.roles).toHaveLength(2);
      expect(result.count).toBe(2);
      expect(result.roles[0].name).toBe('Admin');
      expect(result.roles[0].permissions).toEqual({ manage_users: true });
      expect(mockExecute).toHaveBeenCalledWith(
        expect.stringContaining('WHERE Is_Active = 1'),
        []
      );
    });

    test('should return all roles including inactive when requested', async () => {
      const mockRoles = [
        {
          Role_ID: 1,
          Role_Name: 'Admin',
          Description: 'Admin role',
          Permissions: JSON.stringify({}),
          Is_Active: 1,
          Created_At: new Date()
        }
      ];

      mockExecute.mockResolvedValueOnce([mockRoles]);

      const result = await getAllRoles(mockPool, true);

      expect(result.success).toBe(true);
      expect(mockExecute).toHaveBeenCalledWith(
        expect.stringContaining('SELECT'),
        []
      );
      expect(mockExecute.mock.calls[0][0]).not.toContain('WHERE Is_Active = 1');
    });

    test('should return empty array when no roles exist', async () => {
      mockExecute.mockResolvedValueOnce([[]]);

      const result = await getAllRoles(mockPool, false);

      expect(result.success).toBe(true);
      expect(result.roles).toHaveLength(0);
      expect(result.count).toBe(0);
    });
  });

  describe('getRoleById', () => {
    test('should return role by ID', async () => {
      const mockRole = {
        Role_ID: 1,
        Role_Name: 'Admin',
        Description: 'Admin role',
        Permissions: JSON.stringify({ manage_users: true }),
        Is_Active: 1,
        Created_At: new Date()
      };

      mockExecute.mockResolvedValueOnce([[mockRole]]);

      const result = await getRoleById(mockPool, 1);

      expect(result.success).toBe(true);
      expect(result.role.id).toBe(1);
      expect(result.role.name).toBe('Admin');
      expect(result.role.permissions).toEqual({ manage_users: true });
    });

    test('should throw error if role not found', async () => {
      mockExecute.mockResolvedValueOnce([[]]);

      await expect(getRoleById(mockPool, 999)).rejects.toThrow('Role not found');
    });

    test('should throw error if role ID is invalid', async () => {
      await expect(getRoleById(mockPool, null)).rejects.toThrow('Valid role ID is required');
      await expect(getRoleById(mockPool, undefined)).rejects.toThrow('Valid role ID is required');
      await expect(getRoleById(mockPool, '1')).rejects.toThrow('Valid role ID is required');
    });
  });

  describe('assignRoleToUser', () => {
    test('should assign role to user successfully', async () => {
      const mockUser = { User_ID: 1, Username: 'testuser', Full_Name: 'Test User' };
      const mockRole = { Role_ID: 1, Role_Name: 'Admin' };
      const mockAssignment = {
        User_Role_ID: 1,
        User_ID: 1,
        Role_ID: 1,
        Assigned_By: 1,
        Assigned_At: new Date()
      };

      mockExecute
        .mockResolvedValueOnce([[mockUser]]) // User exists
        .mockResolvedValueOnce([[mockRole]]) // Role exists
        .mockResolvedValueOnce([[]]) // Assignment doesn't exist
        .mockResolvedValueOnce([{ insertId: 1 }]) // Insert assignment
        .mockResolvedValueOnce([[mockAssignment]]); // Get assignment

      const result = await assignRoleToUser(mockPool, 1, 1, 1);

      expect(result.success).toBe(true);
      expect(result.message).toBe('Role assigned successfully');
      expect(result.assignment.userId).toBe(1);
      expect(result.assignment.roleId).toBe(1);
      expect(result.assignment.assignedBy).toBe(1);
    });

    test('should update existing inactive assignment', async () => {
      const mockUser = { User_ID: 1, Username: 'testuser', Full_Name: 'Test User' };
      const mockRole = { Role_ID: 1, Role_Name: 'Admin' };
      const mockAssignment = {
        User_Role_ID: 1,
        User_ID: 1,
        Role_ID: 1,
        Assigned_By: 1,
        Assigned_At: new Date()
      };

      mockExecute
        .mockResolvedValueOnce([[mockUser]])
        .mockResolvedValueOnce([[mockRole]])
        .mockResolvedValueOnce([[{ User_Role_ID: 1 }]]) // Assignment exists
        .mockResolvedValueOnce([{}]) // Update assignment
        .mockResolvedValueOnce([[mockAssignment]]); // Get updated assignment

      const result = await assignRoleToUser(mockPool, 1, 1, 1);

      expect(result.success).toBe(true);
      expect(result.message).toBe('Role assignment updated');
    });

    test('should throw error if user not found', async () => {
      mockExecute.mockResolvedValueOnce([[]]); // User doesn't exist

      await expect(assignRoleToUser(mockPool, 999, 1, 1)).rejects.toThrow('User not found or inactive');
    });

    test('should throw error if role not found', async () => {
      const mockUser = { User_ID: 1, Username: 'testuser', Full_Name: 'Test User' };

      mockExecute
        .mockResolvedValueOnce([[mockUser]])
        .mockResolvedValueOnce([[]]); // Role doesn't exist

      await expect(assignRoleToUser(mockPool, 1, 999, 1)).rejects.toThrow('Role not found or inactive');
    });

    test('should throw error for invalid user ID', async () => {
      await expect(assignRoleToUser(mockPool, null, 1, 1)).rejects.toThrow('Valid user ID is required');
      await expect(assignRoleToUser(mockPool, '1', 1, 1)).rejects.toThrow('Valid user ID is required');
    });

    test('should throw error for invalid role ID', async () => {
      await expect(assignRoleToUser(mockPool, 1, null, 1)).rejects.toThrow('Valid role ID is required');
      await expect(assignRoleToUser(mockPool, 1, '1', 1)).rejects.toThrow('Valid role ID is required');
    });

    test('should throw error for invalid assignedBy', async () => {
      await expect(assignRoleToUser(mockPool, 1, 1, null)).rejects.toThrow('Valid admin ID is required');
      await expect(assignRoleToUser(mockPool, 1, 1, '1')).rejects.toThrow('Valid admin ID is required');
    });
  });

  describe('getUserRoles', () => {
    test('should return all roles assigned to a user', async () => {
      const mockRoles = [
        {
          User_Role_ID: 1,
          User_ID: 1,
          Role_ID: 1,
          Assigned_By: 1,
          Assigned_At: new Date(),
          Role_Name: 'Admin',
          Description: 'Admin role',
          Permissions: JSON.stringify({ manage_users: true })
        },
        {
          User_Role_ID: 2,
          User_ID: 1,
          Role_ID: 2,
          Assigned_By: 1,
          Assigned_At: new Date(),
          Role_Name: 'IT Staff',
          Description: 'IT Staff role',
          Permissions: JSON.stringify({ manage_infrastructure: true })
        }
      ];

      mockExecute.mockResolvedValueOnce([mockRoles]);

      const result = await getUserRoles(mockPool, 1);

      expect(result.success).toBe(true);
      expect(result.userId).toBe(1);
      expect(result.roles).toHaveLength(2);
      expect(result.count).toBe(2);
      expect(result.roles[0].roleName).toBe('Admin');
      expect(result.roles[0].permissions).toEqual({ manage_users: true });
    });

    test('should return empty array when user has no roles', async () => {
      mockExecute.mockResolvedValueOnce([[]]);

      const result = await getUserRoles(mockPool, 1);

      expect(result.success).toBe(true);
      expect(result.roles).toHaveLength(0);
      expect(result.count).toBe(0);
    });

    test('should throw error for invalid user ID', async () => {
      await expect(getUserRoles(mockPool, null)).rejects.toThrow('Valid user ID is required');
      await expect(getUserRoles(mockPool, undefined)).rejects.toThrow('Valid user ID is required');
      await expect(getUserRoles(mockPool, '1')).rejects.toThrow('Valid user ID is required');
    });
  });

  describe('removeRoleFromUser', () => {
    test('should remove role assignment from user', async () => {
      mockExecute
        .mockResolvedValueOnce([[{ User_Role_ID: 1 }]]) // Assignment exists
        .mockResolvedValueOnce([{}]); // Update Is_Active

      const result = await removeRoleFromUser(mockPool, 1, 1);

      expect(result.success).toBe(true);
      expect(result.message).toBe('Role removed from user successfully');
      expect(mockExecute).toHaveBeenCalledWith(
        expect.stringContaining('UPDATE User_Role SET Is_Active = 0'),
        [1, 1]
      );
    });

    test('should throw error if assignment not found', async () => {
      mockExecute.mockResolvedValueOnce([[]]); // Assignment doesn't exist

      await expect(removeRoleFromUser(mockPool, 1, 1)).rejects.toThrow('Role assignment not found');
    });

    test('should throw error for invalid user ID', async () => {
      await expect(removeRoleFromUser(mockPool, null, 1)).rejects.toThrow('Valid user ID is required');
      await expect(removeRoleFromUser(mockPool, '1', 1)).rejects.toThrow('Valid user ID is required');
    });

    test('should throw error for invalid role ID', async () => {
      await expect(removeRoleFromUser(mockPool, 1, null)).rejects.toThrow('Valid role ID is required');
      await expect(removeRoleFromUser(mockPool, 1, '1')).rejects.toThrow('Valid role ID is required');
    });
  });
});

