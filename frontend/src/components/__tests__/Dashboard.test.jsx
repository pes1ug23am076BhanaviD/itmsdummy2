import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { AuthProvider } from '../../contexts/AuthContext';
import Dashboard from '../Dashboard';

const mockAdmin = {
  username: 'adminuser',
  fullName: 'Admin User',
  email: 'admin@example.com',
  role: 'Admin'
};

// Mock useAuth
jest.mock('../../contexts/AuthContext', () => ({
  useAuth: () => ({
    admin: mockAdmin,
    logout: jest.fn(),
  }),
  AuthProvider: ({ children }) => <>{children}</>
}));

describe('Dashboard Component', () => {
  test('renders admin info correctly', () => {
    render(
      <MemoryRouter>
        <Dashboard />
      </MemoryRouter>
    );

    expect(screen.getByText(/Welcome, Admin User/i)).toBeInTheDocument();
    expect(screen.getByText(/adminuser/i)).toBeInTheDocument();
    expect(screen.getByText(/admin@example.com/i)).toBeInTheDocument();
    expect(screen.getByText(/Admin/i)).toBeInTheDocument();
  });

  test('renders quick actions button', () => {
    render(
      <MemoryRouter>
        <Dashboard />
      </MemoryRouter>
    );

    expect(screen.getByText(/Manage Roles/i)).toBeInTheDocument();
  });

  test('logout button calls logout function', () => {
    const mockLogout = jest.fn();
    jest.mock('../../contexts/AuthContext', () => ({
      useAuth: () => ({
        admin: mockAdmin,
        logout: mockLogout
      }),
      AuthProvider: ({ children }) => <>{children}</>
    }));

    render(
      <MemoryRouter>
        <Dashboard />
      </MemoryRouter>
    );

    const logoutButton = screen.getByText(/Logout/i);
    fireEvent.click(logoutButton);

    // Cannot fully test navigation, but logout function should be called
    expect(mockLogout).toHaveBeenCalled();
  });
});
