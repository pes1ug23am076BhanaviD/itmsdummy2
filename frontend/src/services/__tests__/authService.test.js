import { 
  login, 
  logout, 
  verifyToken, 
  getStoredAdmin, 
  getToken, 
  isAuthenticated 
} from '../authService';
import apiClient from '../authService';

// Mock axios
jest.mock('../authService', () => {
  const axios = require('axios');
  return {
    __esModule: true,
    default: axios.create({
      baseURL: 'http://localhost:5000/api',
    }),
    login: jest.fn(),
    logout: jest.fn(),
    verifyToken: jest.fn(),
    getStoredAdmin: jest.fn(),
    getToken: jest.fn(),
    isAuthenticated: jest.fn(),
  };
});

describe('Auth Service', () => {
  beforeEach(() => {
    localStorage.clear();
    jest.clearAllMocks();
  });

  describe('getStoredAdmin', () => {
    test('should return admin object from localStorage', () => {
      const mockAdmin = { id: 1, username: 'admin' };
      localStorage.setItem('admin', JSON.stringify(mockAdmin));
      
      const result = getStoredAdmin();
      expect(result).toEqual(mockAdmin);
    });

    test('should return null if no admin in localStorage', () => {
      const result = getStoredAdmin();
      expect(result).toBeNull();
    });
  });

  describe('getToken', () => {
    test('should return token from localStorage', () => {
      const token = 'test-token';
      localStorage.setItem('token', token);
      
      const result = getToken();
      expect(result).toBe(token);
    });

    test('should return null if no token in localStorage', () => {
      const result = getToken();
      expect(result).toBeNull();
    });
  });

  describe('isAuthenticated', () => {
    test('should return true if token exists', () => {
      localStorage.setItem('token', 'test-token');
      
      const result = isAuthenticated();
      expect(result).toBe(true);
    });

    test('should return false if no token', () => {
      const result = isAuthenticated();
      expect(result).toBe(false);
    });
  });
});

