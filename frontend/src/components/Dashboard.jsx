import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import './Dashboard.css';

export default function Dashboard() {
  const { admin, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  if (!admin) {
    return <div>Loading...</div>;
  }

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
            <button 
              onClick={() => navigate('/roles')} 
              className="action-button"
            >
              Manage Roles
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

