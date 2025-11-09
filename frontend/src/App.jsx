import React from "react";
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { EmployeeProvider, useEmployee } from './contexts/EmployeeContext';
<<<<<<< Updated upstream
=======
import { EmployeeAuthProvider } from './contexts/EmployeeAuthContext';
>>>>>>> Stashed changes
import Login from './components/Login';
import Dashboard from './components/Dashboard';
import RoleManagement from './components/RoleManagement';
import EmployeeLogin from './components/EmployeeLogin';
import EmployeeRegister from './components/EmployeeRegister';
import EmployeeDashboard from './components/EmployeeDashboard';
import ProtectedRoute from './components/ProtectedRoute';
<<<<<<< Updated upstream
=======
import EmployeeAssets from './components/EmployeeAssets';
import EmployeeProtectedRoute from './components/EmployeeProtectedRoute';
>>>>>>> Stashed changes
import './App.css';

function AppRoutes() {
  const { isAuthenticated: adminAuth, loading: adminLoading } = useAuth();
  const { isAuthenticated: employeeAuth, loading: employeeLoading } = useEmployee();

  if (adminLoading || employeeLoading) {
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
      {/* Admin Routes */}
<<<<<<< Updated upstream
      <Route 
        path="/login" 
        element={adminAuth ? <Navigate to="/dashboard" replace /> : <Login />} 
=======
      <Route
        path="/login"
        element={adminAuth ? <Navigate to="/dashboard" replace /> : <Login />}
>>>>>>> Stashed changes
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
<<<<<<< Updated upstream
      
      {/* Employee Routes */}
      <Route 
        path="/employee/login" 
        element={employeeAuth ? <Navigate to="/employee/dashboard" replace /> : <EmployeeLogin />} 
=======

      {/* Employee Authentication */}
      <Route
        path="/employee/login"
        element={<EmployeeLogin />}
>>>>>>> Stashed changes
      />
      <Route
        path="/employee/register"
        element={<EmployeeRegister />}
      />
<<<<<<< Updated upstream
      <Route
        path="/employee/dashboard"
        element={
          <ProtectedRoute employeeRoute={true}>
=======

      {/* Employee Protected Routes */}
      <Route
        path="/employee/dashboard"
        element={
          <ProtectedRoute employeeRoute>
>>>>>>> Stashed changes
            <EmployeeDashboard />
          </ProtectedRoute>
        }
      />
<<<<<<< Updated upstream
      
      {/* Root redirect */}
      <Route 
        path="/" 
        element={<Navigate to={adminAuth ? "/dashboard" : "/login"} replace />} 
=======
      <Route
        path="/employee/assets"
        element={
          <EmployeeProtectedRoute>
            <EmployeeAssets />
          </EmployeeProtectedRoute>
        }
      />

      {/* Root redirect */}
      <Route
        path="/"
        element={<Navigate to={adminAuth ? '/dashboard' : '/login'} replace />}
>>>>>>> Stashed changes
      />
    </Routes>
  );
}

function App() {
  return (
    <Router>
      <AuthProvider>
        <EmployeeProvider>
<<<<<<< Updated upstream
          <AppRoutes />
=======
          <EmployeeAuthProvider>
            <AppRoutes />
          </EmployeeAuthProvider>
>>>>>>> Stashed changes
        </EmployeeProvider>
      </AuthProvider>
    </Router>
  );
}

export default App;

