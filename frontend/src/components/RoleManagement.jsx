import React from "react";
import { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import {
  createRole,
  getAllRoles,
  assignRoleToUser,
  getUserRoles,
  removeRoleFromUser
} from '../services/roleService';
import './RoleManagement.css';

export default function RoleManagement() {
  const { admin } = useAuth();
  const [roles, setRoles] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [activeTab, setActiveTab] = useState('roles'); // 'roles' or 'assign'

  // Form states
  const [newRole, setNewRole] = useState({
    roleName: '',
    description: '',
    permissions: {
      manage_users: false,
      manage_roles: false,
      manage_infrastructure: false,
      view_reports: false,
      manage_settings: false
    }
  });

  const [assignment, setAssignment] = useState({
    userId: '',
    roleId: ''
  });

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      setError('');
      const rolesData = await getAllRoles();
      setRoles(rolesData.roles || []);
      // TODO: Load users when user management is implemented
      setUsers([]);
    } catch (err) {
      setError(err.message || 'Failed to load data');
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
          view_reports: false,
          manage_settings: false
        }
      });
      loadData();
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
        <h1>Role Management</h1>
        <p>Create and assign roles to users</p>
      </div>

      {error && <div className="error-message">{error}</div>}
      {success && <div className="success-message">{success}</div>}

      <div className="tabs">
        <button
          className={`tab ${activeTab === 'roles' ? 'active' : ''}`}
          onClick={() => setActiveTab('roles')}
        >
          Manage Roles
        </button>
        <button
          className={`tab ${activeTab === 'assign' ? 'active' : ''}`}
          onClick={() => setActiveTab('assign')}
        >
          Assign Roles
        </button>
      </div>

      {activeTab === 'roles' && (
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
                  placeholder="Describe the role's purpose and responsibilities"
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
                      <span>{permission.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())}</span>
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
            <h2>Existing Roles</h2>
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
                    <div className="role-meta">
                      <span>Created: {new Date(role.createdAt).toLocaleDateString()}</span>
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
            <form onSubmit={handleAssignRole} className="role-form">
              <div className="form-group">
                <label htmlFor="userId">User *</label>
                <select
                  id="userId"
                  value={assignment.userId}
                  onChange={(e) => setAssignment({ ...assignment, userId: e.target.value })}
                  required
                >
                  <option value="">Select a user</option>
                  {users.map((user) => (
                    <option key={user.id} value={user.id}>
                      {user.fullName} ({user.username})
                    </option>
                  ))}
                </select>
                {users.length === 0 && (
                  <p className="hint">No users available. User management will be implemented in a future story.</p>
                )}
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

              <button type="submit" className="submit-button" disabled={users.length === 0}>
                Assign Role
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

