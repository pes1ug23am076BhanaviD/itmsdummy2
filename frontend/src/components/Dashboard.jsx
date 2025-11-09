<<<<<<< HEAD
<<<<<<< HEAD
=======
 feature/8.1-dashboard
>>>>>>> 730349e54cd20937831eee2d81609ed9bb76f8da
import { useNavigate } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";
import "./Dashboard.css";
import { useEffect, useState } from "react";
<<<<<<< HEAD
=======
=======

>>>>>>> 730349e54cd20937831eee2d81609ed9bb76f8da
import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import axios from 'axios';
import './Dashboard.css';
<<<<<<< HEAD
>>>>>>> main
=======
 main
>>>>>>> 730349e54cd20937831eee2d81609ed9bb76f8da

const DEFAULT_MODULES = ['assets', 'licenses', 'monitoring', 'reports', 'roles'];

const MODULE_CONFIG = {
  assets: {
    label: 'Assets',
    endpoint: '/api/dashboard/assets'
  },
  licenses: {
    label: 'Licenses',
    endpoint: '/api/dashboard/licenses'
  },
  monitoring: {
    label: 'Monitoring',
    endpoint: '/api/dashboard/monitoring'
  },
  reports: {
    label: 'Reports',
    endpoint: '/api/dashboard/reports'
  }
};

const QUICK_ACTIONS = {
  roles: {
    label: 'Manage Roles',
    navigateTo: '/roles'
  }
};

export default function Dashboard() {
  const { admin, modules, logout } = useAuth();
  const navigate = useNavigate();
  const [dashboardData, setDashboardData] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

feature/8.1-dashboard
  const [overview, setOverview] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const assignedModules = useMemo(() => {
    const modules = Array.isArray(admin?.modules) ? admin.modules : null;
    if (modules && modules.length > 0) {
      const normalized = modules
        .filter((module) => typeof module === 'string')
        .map((module) => module.trim().toLowerCase());
      const unique = [...new Set(normalized)];
      return unique.length > 0 ? unique : DEFAULT_MODULES;
    }
    return DEFAULT_MODULES;
  }, [admin?.modules]);

  const dataModuleKeys = useMemo(
    () => assignedModules.filter((module) => MODULE_CONFIG[module]),
    [assignedModules]
  );

  const quickActionKeys = useMemo(
    () => assignedModules.filter((module) => QUICK_ACTIONS[module]),
    [assignedModules]
  );

  const quickActions = useMemo(
    () => quickActionKeys.map((key) => ({ key, ...QUICK_ACTIONS[key] })),
    [quickActionKeys]
  );

  // Define all available modules with their routes and descriptions
  const allModules = {
    assets: { name: 'Assets', route: '/assets', description: 'Manage IT assets' },
    licenses: { name: 'Licenses', route: '/licenses', description: 'Manage software licenses' },
    users: { name: 'Users', route: '/users', description: 'Manage users' },
    roles: { name: 'Roles', route: '/roles', description: 'Manage roles and permissions' },
    reports: { name: 'Reports', route: '/reports', description: 'View reports and analytics' },
    settings: { name: 'Settings', route: '/settings', description: 'System settings' }
  };

  const accessibleModules = useMemo(() => {
    if (Array.isArray(modules) && modules.length > 0) {
      return modules.map((module) => allModules[module]).filter(Boolean);
    }
    return Object.values(allModules);
  }, [modules]);
 main

  const handleLogout = async () => {
    await logout();
    navigate("/login");
  };

  useEffect(() => {
<<<<<<< HEAD
=======
feature/8.1-dashboard
    fetch("http://127.0.0.1:5000/api/dashboard/overview")
      .then((res) => {
        if (!res.ok) throw new Error("Failed to load dashboard overview");
        return res.json();
      })
      .then((data) => {
        setOverview(data);
        setLoading(false);
      })
      .catch((err) => {
        console.error(err);
        setError(err.message);
        setLoading(false);
      });
  }, []);

  if (!admin) {
    return <div>Loading...</div>;

>>>>>>> 730349e54cd20937831eee2d81609ed9bb76f8da
    if (!admin) {
      return;
    }

    if (dataModuleKeys.length === 0) {
      setDashboardData({});
      setError('');
      setLoading(false);
      return;
    }

    let isActive = true;
    const start = performance.now();

    const fetchDashboardData = async () => {
      setLoading(true);
      setError('');

      const results = await Promise.allSettled(
        dataModuleKeys.map(async (moduleKey) => {
          const response = await axios.get(MODULE_CONFIG[moduleKey].endpoint);
          return [moduleKey, response?.data?.data ?? []];
        })
      );

      if (!isActive) {
        return;
      }

      const nextData = {};
      const failedModules = [];

      results.forEach((result, index) => {
        const moduleKey = dataModuleKeys[index];
        if (result.status === 'fulfilled') {
          const [, data] = result.value;
          nextData[moduleKey] = Array.isArray(data) ? data : [];
        } else {
          nextData[moduleKey] = [];
          failedModules.push(MODULE_CONFIG[moduleKey].label);
        }
      });

      setDashboardData(nextData);
      if (failedModules.length > 0) {
        setError(`Failed to load: ${failedModules.join(', ')}`);
      } else {
        setError('');
      }

      setLoading(false);
      const duration = performance.now() - start;
      console.log(`Dashboard loaded in ${duration.toFixed(2)}ms`);
    };

    fetchDashboardData();

    return () => {
      isActive = false;
    };
  }, [admin, dataModuleKeys]);

  if (!admin || loading) {
    return <div>Loading dashboard...</div>;
<<<<<<< HEAD
=======
 main
>>>>>>> 730349e54cd20937831eee2d81609ed9bb76f8da
  }

  return (
    <div className="dashboard-container">
      {/* Header */}
      <div className="dashboard-header">
        <div>
          <h1>Welcome, {admin.fullName || admin.username}!</h1>
          <p>IT Infrastructure Management System</p>
        </div>
        <button onClick={handleLogout} className="logout-button">
          Logout
        </button>
      </div>

<<<<<<< HEAD
=======
 feature/8.1-dashboard
      {/* Admin Info */}

>>>>>>> 730349e54cd20937831eee2d81609ed9bb76f8da
      {error && (
        <div className="dashboard-alert" role="alert">
          {error}
        </div>
      )}

<<<<<<< HEAD
=======
 main
>>>>>>> 730349e54cd20937831eee2d81609ed9bb76f8da
      <div className="dashboard-content">
        <div className="info-card">
          <h2>Admin Information</h2>
          <div className="info-grid">
            <div className="info-item">
              <label>Username:</label>
              <span>{admin.username}</span>
            </div>
            <div className="info-item">
              <label>Email:</label>
              <span>{admin.email}</span>
            </div>
            <div className="info-item">
              <label>Full Name:</label>
              <span>{admin.fullName}</span>
            </div>
            <div className="info-item">
              <label>Role:</label>
              <span className="role-badge">{admin.role}</span>
            </div>
          </div>
        </div>

<<<<<<< HEAD
=======
 feature/8.1-dashboard
        {/* Quick Actions */}
        <div className="welcome-card">
          <h2>Quick Actions</h2>
          <div className="quick-actions">
            <button onClick={() => navigate("/roles")} className="action-button">
              Manage Roles
            </button>

>>>>>>> 730349e54cd20937831eee2d81609ed9bb76f8da
        <div className="action-cards">
          <h2>Available Modules</h2>
          {accessibleModules.length === 0 ? (
            <p className="no-modules">No modules available. Please contact your administrator.</p>
          ) : (
            <div className="modules-grid">
              {accessibleModules.map((module) => (
                <div
                  key={module.route}
                  className="action-card"
                  role="button"
                  tabIndex={0}
                  onClick={() => navigate(module.route)}
                  onKeyUp={(event) => {
                    if (event.key === 'Enter' || event.key === ' ') {
                      navigate(module.route);
                    }
                  }}
                >
                  <h3>{module.name}</h3>
                  <p>{module.description}</p>
                  <span className="action-link">Open Module →</span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="welcome-card">
          <h2>Quick Actions</h2>
          <div className="quick-actions">
            {quickActions.length === 0 ? (
              <p className="no-actions">No quick actions available</p>
            ) : (
              quickActions.map(({ key, label, navigateTo }) => (
                <button
                  key={key}
                  onClick={() => navigate(navigateTo)}
                  className="action-button"
                >
                  {label}
                </button>
              ))
            )}
<<<<<<< HEAD
=======
 main
>>>>>>> 730349e54cd20937831eee2d81609ed9bb76f8da
          </div>
        </div>

        <div className="dashboard-sections">
          <h2>Dashboard Data</h2>
          {dataModuleKeys.length === 0 ? (
            <p className="no-data">No modules assigned to your account yet.</p>
          ) : (
            dataModuleKeys.map((moduleKey) => {
              const { label } = MODULE_CONFIG[moduleKey];
              const items = dashboardData[moduleKey] || [];
              return (
                <div key={moduleKey} className="section">
                  <h3>
                    {label} ({items.length})
                  </h3>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* New Section: System Overview */}
      <div className="system-overview-section">
        <h2 className="overview-title">📊 System Overview</h2>

        {loading ? (
          <p className="loading-text">Loading system data...</p>
        ) : error ? (
          <p className="error-text">Error: {error}</p>
        ) : (
          <div className="overview-grid">
            {/* Assets */}
            <div className="overview-card blue">
              <h3>Assets</h3>
              <p>Total: {overview.assets.total}</p>
              <p>Assigned: {overview.assets.assigned}</p>
              <p>Expiring Soon: {overview.assets.expiring_soon}</p>
            </div>

            {/* Licenses */}
            <div className="overview-card green">
              <h3>Licenses</h3>
              <p>Total: {overview.licenses.total}</p>
              <p>Expiring Soon: {overview.licenses.expiring_soon}</p>
            </div>

            {/* Backups */}
            <div
              className={`overview-card ${
                overview.backups.last_status === "Failed"
                  ? "red"
                  : overview.backups.last_status === "No backups found"
                  ? "gray"
                  : "purple"
              }`}
            >
              <h3>Backups</h3>
              <p>Last: {overview.backups.last_backup || "None"}</p>
              <p>Status: {overview.backups.last_status}</p>
              <p>Time: {overview.backups.last_modified || "—"}</p>
            </div>

            {/* Metrics */}
            <div className="overview-card orange">
              <h3>Metrics</h3>
              <p>CPU Usage: {overview.metrics.avg_cpu_usage}</p>
              <p>Memory Usage: {overview.metrics.avg_memory_usage}</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
<<<<<<< HEAD
}
=======
}
>>>>>>> 730349e54cd20937831eee2d81609ed9bb76f8da
