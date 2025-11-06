import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { createRole, getAllRoles, assignRoleToUser } from '../services/roleService';
import './RoleManagement.css';

export default function RoleManagement() {
  const navigate = useNavigate();
  const [roles, setRoles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [activeTab, setActiveTab] = useState('create'); // 'create' or 'assign'

  const [newRole, setNewRole] = useState({
    roleName: '',
    description: '',
    permissions: {
      manage_users: false,
      manage_roles: false,
      manage_infrastructure: false,
      view_reports: false
    }
  });

  const [assignment, setAssignment] = useState({
    userId: '',
    roleId: ''
  });

  useEffect(() => {
    loadRoles();
  }, []);

  const loadRoles = async () => {
    try {
      setLoading(true);
      const data = await getAllRoles();
      setRoles(data.roles || []);
    } catch (err) {
      setError(err.message || 'Failed to load roles');
    } finally {
      setLoading(false);
    }
  };

  const handleCreateRole = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    try {
      await createRole(newRole.roleName, newRole.description, newRole.permissions);
      setSuccess('Role created successfully!');
      setNewRole({
        roleName: '',
        description: '',
        permissions: {
          manage_users: false,
          manage_roles: false,
          manage_infrastructure: false,
          view_reports: false
        }
      });
      loadRoles();
    } catch (err) {
      setError(err.message || 'Failed to create role');
    }
  };

  const handleAssignRole = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!assignment.userId || !assignment.roleId) {
      setError('Please select both user and role');
      return;
    }

    try {
      await assignRoleToUser(parseInt(assignment.userId), parseInt(assignment.roleId));
      setSuccess('Role assigned successfully!');
      setAssignment({ userId: '', roleId: '' });
    } catch (err) {
      setError(err.message || 'Failed to assign role');
    }
  };

  const togglePermission = (permission) => {
    setNewRole({
      ...newRole,
      permissions: {
        ...newRole.permissions,
        [permission]: !newRole.permissions[permission]
      }
    });
  };

  if (loading) {
    return <div className="loading">Loading...</div>;
  }

  return (
    <div className="role-management-container">
      <div className="role-management-header">
        <div>
          <h1>Role Management</h1>
          <p>Create and assign roles to users</p>
        </div>
        <button onClick={() => navigate('/dashboard')} className="back-button">
          Back to Dashboard
        </button>
      </div>

      {error && <div className="error-message">{error}</div>}
      {success && <div className="success-message">{success}</div>}

      <div className="tabs">
        <button
          className={`tab ${activeTab === 'create' ? 'active' : ''}`}
          onClick={() => setActiveTab('create')}
        >
          Create Role
        </button>
        <button
          className={`tab ${activeTab === 'assign' ? 'active' : ''}`}
          onClick={() => setActiveTab('assign')}
        >
          Assign Role
        </button>
      </div>

      {activeTab === 'create' && (
        <div className="role-management-content">
          <div className="create-role-section">
            <h2>Create New Role</h2>
            <form onSubmit={handleCreateRole} className="role-form">
              <div className="form-group">
                <label htmlFor="roleName">Role Name *</label>
                <input
                  type="text"
                  id="roleName"
                  value={newRole.roleName}
                  onChange={(e) => setNewRole({ ...newRole, roleName: e.target.value })}
                  placeholder="e.g., Manager, Developer"
                  required
                  maxLength={50}
                />
              </div>

              <div className="form-group">
                <label htmlFor="description">Description</label>
                <textarea
                  id="description"
                  value={newRole.description}
                  onChange={(e) => setNewRole({ ...newRole, description: e.target.value })}
                  placeholder="Describe the role"
                  rows={3}
                />
              </div>

              <div className="form-group">
                <label>Permissions</label>
                <div className="permissions-grid">
                  {Object.keys(newRole.permissions).map((permission) => (
                    <label key={permission} className="permission-checkbox">
                      <input
                        type="checkbox"
                        checked={newRole.permissions[permission]}
                        onChange={() => togglePermission(permission)}
                      />
                      <span>{permission.replace(/_/g, ' ')}</span>
                    </label>
                  ))}
                </div>
              </div>

              <button type="submit" className="submit-button">
                Create Role
              </button>
            </form>
          </div>

          <div className="roles-list-section">
            <h2>Existing Roles ({roles.length})</h2>
            {roles.length === 0 ? (
              <p className="no-data">No roles found. Create your first role above.</p>
            ) : (
              <div className="roles-grid">
                {roles.map((role) => (
                  <div key={role.id} className="role-card">
                    <h3>{role.name}</h3>
                    {role.description && <p>{role.description}</p>}
                    <div className="permissions-list">
                      <strong>Permissions:</strong>
                      <ul>
                        {Object.entries(role.permissions || {})
                          .filter(([_, value]) => value)
                          .map(([key]) => (
                            <li key={key}>{key.replace(/_/g, ' ')}</li>
                          ))}
                        {Object.values(role.permissions || {}).every(v => !v) && (
                          <li>No permissions</li>
                        )}
                      </ul>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {activeTab === 'assign' && (
        <div className="role-management-content">
          <div className="assign-role-section">
            <h2>Assign Role to User</h2>
            <p className="hint">Note: User management will be implemented in a future story. For now, you can create roles.</p>
            <form onSubmit={handleAssignRole} className="role-form">
              <div className="form-group">
                <label htmlFor="userId">User ID *</label>
                <input
                  type="number"
                  id="userId"
                  value={assignment.userId}
                  onChange={(e) => setAssignment({ ...assignment, userId: e.target.value })}
                  placeholder="Enter user ID"
                  required
                />
              </div>

              <div className="form-group">
                <label htmlFor="roleId">Role *</label>
                <select
                  id="roleId"
                  value={assignment.roleId}
                  onChange={(e) => setAssignment({ ...assignment, roleId: e.target.value })}
                  required
                >
                  <option value="">Select a role</option>
                  {roles.map((role) => (
                    <option key={role.id} value={role.id}>
                      {role.name}
                    </option>
                  ))}
                </select>
              </div>

              <button type="submit" className="submit-button">
                Assign Role
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
