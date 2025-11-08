import { useNavigate } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";
import "./Dashboard.css";
import { useEffect, useState } from "react";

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

  const [overview, setOverview] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const handleLogout = async () => {
    await logout();
    navigate("/login");
  };

  useEffect(() => {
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

      {/* Admin Info */}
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

        {/* Quick Actions */}
        <div className="welcome-card">
          <h2>Quick Actions</h2>
          <div className="quick-actions">
            <button onClick={() => navigate("/roles")} className="action-button">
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
}
