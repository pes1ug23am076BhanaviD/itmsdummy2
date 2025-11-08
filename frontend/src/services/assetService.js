import employeeClient from './employeeAuthService';

export async function getAssignedAssets() {
  try {
    const response = await employeeClient.get('/assets/my');
    return response.data;
  } catch (error) {
    throw new Error(error.response?.data?.error || error.message || 'Failed to load assets');
  }
}
