<<<<<<< Updated upstream
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useEmployee } from '../contexts/EmployeeContext';
=======
import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useEmployee } from '../contexts/EmployeeContext';
import { useEmployeeAuth } from '../contexts/EmployeeAuthContext';
>>>>>>> Stashed changes
import './Login.css';

export default function EmployeeLogin() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const { login } = useEmployee();
  const navigate = useNavigate();
<<<<<<< Updated upstream
=======
  const { login: legacyLogin } = useEmployee();
  const { login } = useEmployeeAuth();
>>>>>>> Stashed changes

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
<<<<<<< Updated upstream
      await login(username, password);
      setTimeout(() => {
        navigate('/employee/dashboard');
      }, 100);
=======
      if (login) {
        await login(username, password);
        setTimeout(() => {
          navigate('/employee/assets', { replace: true });
        }, 150);
      } else if (legacyLogin) {
        await legacyLogin(username, password);
        navigate('/employee/dashboard');
      } else {
        throw new Error('Employee authentication is not configured');
      }
>>>>>>> Stashed changes
    } catch (err) {
      setError(err.message || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-container">
      <div className="login-card">
        <h1>Employee Login</h1>
        <p>Access your assigned assets</p>
        
        {error && <div className="error-message">{error}</div>}
        
        <form onSubmit={handleSubmit} className="login-form">
          <div className="form-group">
            <label htmlFor="username">Username</label>
            <input
              type="text"
              id="username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="Enter your username"
              required
              disabled={loading}
            />
          </div>

          <div className="form-group">
            <label htmlFor="password">Password</label>
            <input
              type="password"
              id="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
              required
              disabled={loading}
            />
          </div>

          <button type="submit" className="login-button" disabled={loading}>
            {loading ? 'Logging in...' : 'Login'}
          </button>
        </form>

        <div className="login-footer">
          <p>Don't have an account? <a href="/employee/register">Register here</a></p>
<<<<<<< Updated upstream
          <p><a href="/login">Admin Login</a></p>
=======
          <p>
            Need admin access? <Link to="/login">Go to admin login</Link>
          </p>
>>>>>>> Stashed changes
        </div>
      </div>
    </div>
  );
}

