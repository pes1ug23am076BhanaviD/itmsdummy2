import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import './Dashboard.css';

export default function Dashboard() {
  const { admin, modules, logout } = useAuth();
  const navigate = useNavigate();

  // Define all available modules with their routes and descriptions
  const allModules = {
    assets: { name: 'Assets', route: '/assets', description: 'Manage IT assets' },
    licenses: { name: 'Licenses', route: '/licenses', description: 'Manage software licenses' },
    users: { name: 'Users', route: '/users', description: 'Manage users' },
    roles: { name: 'Roles', route: '/roles', description: 'Manage roles and permissions' },
    reports: { name: 'Reports', route: '/reports', description: 'View reports and analytics' },
    settings: { name: 'Settings', route: '/settings', description: 'System settings' }
  };

  // Filter modules based on user's access
  const accessibleModules = modules.length > 0 
    ? modules.map(module => allModules[module]).filter(Boolean)
    : Object.values(allModules); // If no modules specified, show all (for backward compatibility)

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

        <div className="action-cards">
          <h2>Available Modules</h2>
          {accessibleModules.length === 0 ? (
            <p className="no-modules">No modules available. Please contact your administrator.</p>
          ) : (
            <div className="modules-grid">
              {accessibleModules.map((module, index) => (
                <div 
                  key={index} 
                  className="action-card" 
                  onClick={() => navigate(module.route)}
                >
                  <h3>{module.name}</h3>
                  <p>{module.description}</p>
                  <button className="action-button">Access Module →</button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

