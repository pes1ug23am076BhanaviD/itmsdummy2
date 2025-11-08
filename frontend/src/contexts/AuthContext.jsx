import React, { createContext, useState, useEffect, useContext } from 'react';
import PropTypes from 'prop-types';
import { login as loginService, logout as logoutService, verifyToken, getStoredAdmin, isAuthenticated } from '../services/authService';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [admin, setAdmin] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    // Check if user is already logged in
    const checkAuth = async () => {
      try {
        if (isAuthenticated()) {
          const storedAdmin = getStoredAdmin();
          setAdmin(storedAdmin);
          
          // Verify token is still valid
          try {
            await verifyToken();
          } catch {
            // Token invalid, clear storage
            setAdmin(null);
            localStorage.removeItem('token');
            localStorage.removeItem('admin');
          }
        }
      } catch (err) {
        console.error('Auth check error:', err);
        setAdmin(null);
      } finally {
        setLoading(false);
      }
    };

    checkAuth();
  }, []);

  const login = async (username, password) => {
    try {
      setError(null);
      const response = await loginService(username, password);
      setAdmin(response.admin);
      // Force a small delay to ensure state is updated before navigation
      await new Promise(resolve => setTimeout(resolve, 100));
      return response;
    } catch (err) {
      setError(err.message);
      throw err;
    }
  };

  const logout = async () => {
    try {
      await logoutService();
    } finally {
      setAdmin(null);
      setError(null);
    }
  };

  const value = {
    admin,
    loading,
    error,
    login,
    logout,
    isAuthenticated: !!admin && isAuthenticated(),
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

AuthProvider.propTypes = {
  children: PropTypes.node.isRequired
};

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}

