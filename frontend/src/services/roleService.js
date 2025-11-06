import apiClient from './authService.js';

export async function createRole(roleName, description, permissions = {}) {
  try {
    const response = await apiClient.post('/roles', {
      roleName,
      description,
      permissions
    });
    return response.data;
  } catch (error) {
    throw new Error(
      error.response?.data?.error || error.message || 'Failed to create role'
    );
  }
}

export async function getAllRoles(includeInactive = false) {
  try {
    const response = await apiClient.get('/roles', {
      params: { includeInactive }
    });
    return response.data;
  } catch (error) {
    throw new Error(
      error.response?.data?.error || error.message || 'Failed to fetch roles'
    );
  }
}

export async function getRoleById(roleId) {
  try {
    const response = await apiClient.get(`/roles/${roleId}`);
    return response.data;
  } catch (error) {
    throw new Error(
      error.response?.data?.error || error.message || 'Failed to fetch role'
    );
  }
}

export async function assignRoleToUser(userId, roleId) {
  try {
    const response = await apiClient.post('/roles/assign', {
      userId,
      roleId
    });
    return response.data;
  } catch (error) {
    throw new Error(
      error.response?.data?.error || error.message || 'Failed to assign role'
    );
  }
}

export async function getUserRoles(userId) {
  try {
    const response = await apiClient.get(`/roles/user/${userId}`);
    return response.data;
  } catch (error) {
    throw new Error(
      error.response?.data?.error || error.message || 'Failed to fetch user roles'
    );
  }
}

export async function removeRoleFromUser(userId, roleId) {
  try {
    const response = await apiClient.delete(`/roles/assign/${userId}/${roleId}`);
    return response.data;
  } catch (error) {
    throw new Error(
      error.response?.data?.error || error.message || 'Failed to remove role'
    );
  }
}
