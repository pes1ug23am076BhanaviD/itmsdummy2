import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import axios from 'axios';
import './Dashboard.css';

export default function Dashboard() {
  const { admin, logout } = useAuth();
  const navigate = useNavigate();
  const [dashboardData, setDashboardData] = useState({
    assets: [],
    licenses: [],
    monitoring: [],
    reports: []
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  useEffect(() => {
    const fetchDashboardData = async () => {
      const start = performance.now();

      try {
        const [assetsRes, licensesRes, monitoringRes, reportsRes] = await Promise.all([
          axios.get('/api/dashboard/assets'),
          axios.get('/api/dashboard/licenses'),
          axios.get('/api/dashboard/monitoring'),
          axios.get('/api/dashboard/reports')
        ]);

        setDashboardData({
          assets: assetsRes.data.data,
          licenses: licensesRes.data.data,
          monitoring: monitoringRes.data.data,
          reports: reportsRes.data.data
        });

      } catch (err) {
        setError(err.message || 'Failed to load dashboard data');
      } finally {
        setLoading(false);
        const duration = performance.now() - start;
        console.log(`Dashboard loaded in ${duration.toFixed(2)}ms`);
      }
    };

    fetchDashboardData();
  }, []);

  if (!admin || loading) return <div>Loading dashboard...</div>;
  if (error) return <div>Error: {error}</div>;

  return (
    <div className="dashboard-container">
      <div className="dashboard-header">
        <div>
          <h1>Welcome, {admin.fullName || admin.username}!</h1>
          <p>IT Infrastructure Management System</p>
        </div>
        <button onClick={handleLogout} className="logout-button">
          Logout
        </button>
      </div>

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

        <div className="welcome-card">
          <h2>Quick Actions</h2>
          <div className="quick-actions">
            <button onClick={() => navigate('/roles')} className="action-button">
              Manage Roles
            </button>
          </div>
        </div>

        <div className="dashboard-sections">
          <h2>Dashboard Data</h2>
          <div className="section">
            <h3>Assets ({dashboardData.assets.length})</h3>
          </div>
          <div className="section">
            <h3>Licenses ({dashboardData.licenses.length})</h3>
          </div>
          <div className="section">
            <h3>Monitoring ({dashboardData.monitoring.length})</h3>
          </div>
          <div className="section">
            <h3>Reports ({dashboardData.reports.length})</h3>
          </div>
        </div>
      </div>
    </div>
  );
}
