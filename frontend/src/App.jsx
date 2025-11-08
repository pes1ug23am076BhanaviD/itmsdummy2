import React from "react";
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { EmployeeAuthProvider } from './contexts/EmployeeAuthContext';
import Login from './components/Login';
import Dashboard from './components/Dashboard';
import RoleManagement from './components/RoleManagement';
import ProtectedRoute from './components/ProtectedRoute';
import EmployeeLogin from './components/EmployeeLogin';
import EmployeeAssets from './components/EmployeeAssets';
import EmployeeProtectedRoute from './components/EmployeeProtectedRoute';
import './App.css';

function AppRoutes() {
  const { isAuthenticated, loading } = useAuth();

  // Show loading while checking authentication
  if (loading) {
    return (
      <div style={{ 
        display: 'flex', 
        justifyContent: 'center', 
        alignItems: 'center', 
        minHeight: '100vh',
        color: 'white',
        fontSize: '18px'
      }}>
        Loading...
      </div>
    );
  }

  return (
    <Routes>
      <Route 
        path="/login" 
        element={isAuthenticated ? <Navigate to="/dashboard" replace /> : <Login />} 
      />
      <Route
        path="/employee/login"
        element={<EmployeeLogin />}
      />
      <Route
        path="/employee/assets"
        element={
          <EmployeeProtectedRoute>
            <EmployeeAssets />
          </EmployeeProtectedRoute>
        }
      />
      <Route
        path="/dashboard"
        element={
          <ProtectedRoute>
            <Dashboard />
          </ProtectedRoute>
        }
      />
      <Route
        path="/roles"
        element={
          <ProtectedRoute>
            <RoleManagement />
          </ProtectedRoute>
        }
      />
      <Route 
        path="/" 
        element={<Navigate to={isAuthenticated ? "/dashboard" : "/login"} replace />} 
      />
    </Routes>
  );
}

function App() {
  return (
    <Router>
      <AuthProvider>
        <EmployeeAuthProvider>
          <AppRoutes />
        </EmployeeAuthProvider>
      </AuthProvider>
    </Router>
  );
}

export default App;

