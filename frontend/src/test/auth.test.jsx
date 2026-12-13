import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import { AuthProvider } from '../context/AuthContext.jsx';
import { ProtectedRoute } from '../components/ProtectedRoute.jsx';
import { Header } from '../components/Header.jsx';
import { Login } from '../pages/Login.jsx';
import { Register } from '../pages/Register.jsx';
import * as authApi from '../api/auth.js';

vi.mock('../api/auth.js', () => ({
  login: vi.fn(),
  register: vi.fn(),
  getMe: vi.fn(),
}));

function renderWithRouter(ui, { initialEntries = ['/'] } = {}) {
  return render(
    <MemoryRouter initialEntries={initialEntries}>
      <AuthProvider>{ui}</AuthProvider>
    </MemoryRouter>
  );
}

describe('Frontend Auth & Navigation (Red -> Green)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
  });

  describe('ProtectedRoute', () => {
    it('redirects unauthenticated users to /login', async () => {
      renderWithRouter(
        <Routes>
          <Route path="/login" element={<div>Login Page</div>} />
          <Route
            path="/my-bookings"
            element={
              <ProtectedRoute>
                <div>Secret Bookings</div>
              </ProtectedRoute>
            }
          />
        </Routes>,
        { initialEntries: ['/my-bookings'] }
      );

      expect(await screen.findByText('Login Page')).toBeInTheDocument();
      expect(screen.queryByText('Secret Bookings')).not.toBeInTheDocument();
    });

    it('redirects non-admin users away from admin routes', async () => {
      localStorage.setItem('vibe_token', 'user-jwt');
      authApi.getMe.mockResolvedValueOnce({
        user: { id: 1, name: 'Alice', email: 'alice@example.com', role: 'user' },
      });

      renderWithRouter(
        <Routes>
          <Route path="/" element={<div>Home Dashboard</div>} />
          <Route
            path="/admin/events"
            element={
              <ProtectedRoute requireAdmin>
                <div>Admin Panel</div>
              </ProtectedRoute>
            }
          />
        </Routes>,
        { initialEntries: ['/admin/events'] }
      );

      expect(await screen.findByText('Home Dashboard')).toBeInTheDocument();
      expect(screen.queryByText('Admin Panel')).not.toBeInTheDocument();
    });

    it('renders admin route when user has admin role', async () => {
      localStorage.setItem('vibe_token', 'admin-jwt');
      authApi.getMe.mockResolvedValueOnce({
        user: { id: 2, name: 'Boss', email: 'admin@example.com', role: 'admin' },
      });

      renderWithRouter(
        <Routes>
          <Route
            path="/admin/events"
            element={
              <ProtectedRoute requireAdmin>
                <div>Admin Panel</div>
              </ProtectedRoute>
            }
          />
        </Routes>,
        { initialEntries: ['/admin/events'] }
      );

      expect(await screen.findByText('Admin Panel')).toBeInTheDocument();
    });
  });

  describe('Header', () => {
    it('shows SIGN IN and REGISTER links when logged out', () => {
      renderWithRouter(<Header />);

      expect(screen.getByText(/VIBE\./i)).toBeInTheDocument();
      expect(screen.getByRole('link', { name: /events/i })).toBeInTheDocument();
      expect(screen.getByRole('link', { name: /sign in/i })).toBeInTheDocument();
      expect(screen.getByRole('link', { name: /register/i })).toBeInTheDocument();
      expect(screen.queryByRole('link', { name: /my bookings/i })).not.toBeInTheDocument();
    });

    it('shows MY BOOKINGS and ADMIN EVENTS for admin and requires confirmation to sign out', async () => {
      localStorage.setItem('vibe_token', 'admin-jwt');
      authApi.getMe.mockResolvedValueOnce({
        user: { id: 1, name: 'Admin Boss', email: 'admin@example.com', role: 'admin' },
      });

      const user = userEvent.setup();
      renderWithRouter(<Header />);

      expect(await screen.findByRole('link', { name: /my bookings/i })).toBeInTheDocument();
      expect(screen.getByRole('link', { name: /admin events/i })).toBeInTheDocument();

      await user.click(screen.getByRole('button', { name: /sign out/i }));
      expect(screen.getByRole('dialog')).toBeInTheDocument();
      expect(screen.queryByRole('link', { name: /sign in/i })).not.toBeInTheDocument();

      await user.click(screen.getByRole('button', { name: /stay signed in/i }));
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
      expect(screen.getByRole('link', { name: /admin events/i })).toBeInTheDocument();

      await user.click(screen.getByRole('button', { name: /sign out/i }));
      await user.click(screen.getByRole('button', { name: /confirm sign out/i }));
      await waitFor(() => {
        expect(screen.getByRole('link', { name: /sign in/i })).toBeInTheDocument();
      });
    });
  });

  describe('Login page', () => {
    it('logs in user and redirects to home', async () => {
      authApi.login.mockResolvedValueOnce({
        token: 'fresh-jwt',
        user: { id: 1, name: 'Alice', email: 'alice@example.com', role: 'user' },
      });

      const user = userEvent.setup();
      renderWithRouter(
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/" element={<div>Home Dashboard</div>} />
        </Routes>,
        { initialEntries: ['/login'] }
      );

      await user.type(screen.getByLabelText(/email/i), 'alice@example.com');
      await user.type(screen.getByLabelText(/password/i), 'Password123');
      await user.click(screen.getByRole('button', { name: /sign in/i }));

      expect(await screen.findByText('Home Dashboard')).toBeInTheDocument();
      expect(localStorage.getItem('vibe_token')).toBe('fresh-jwt');
    });

    it('displays API error when login fails', async () => {
      authApi.login.mockRejectedValueOnce(new Error('Invalid email or password'));

      const user = userEvent.setup();
      renderWithRouter(<Login />);

      await user.type(screen.getByLabelText(/email/i), 'alice@example.com');
      await user.type(screen.getByLabelText(/password/i), 'wrongpass');
      await user.click(screen.getByRole('button', { name: /sign in/i }));

      expect(await screen.findByRole('alert')).toHaveTextContent(
        /invalid email or password/i
      );
    });
  });

  describe('Register page', () => {
    it('registers user and redirects to home', async () => {
      authApi.register.mockResolvedValueOnce({
        token: 'reg-jwt',
        user: { id: 3, name: 'Bob', email: 'bob@example.com', role: 'user' },
      });

      const user = userEvent.setup();
      renderWithRouter(
        <Routes>
          <Route path="/register" element={<Register />} />
          <Route path="/" element={<div>Home Dashboard</div>} />
        </Routes>,
        { initialEntries: ['/register'] }
      );

      await user.type(screen.getByLabelText(/name/i), 'Bob');
      await user.type(screen.getByLabelText(/email/i), 'bob@example.com');
      await user.type(screen.getByLabelText(/password/i), 'Password123');
      await user.click(screen.getByRole('button', { name: /create account/i }));

      expect(await screen.findByText('Home Dashboard')).toBeInTheDocument();
      expect(authApi.register).toHaveBeenCalledWith({
        name: 'Bob',
        email: 'bob@example.com',
        password: 'Password123',
      });
    });

    it('shows duplicate email error from server', async () => {
      authApi.register.mockRejectedValueOnce(
        new Error('Email is already registered')
      );

      const user = userEvent.setup();
      renderWithRouter(<Register />);

      await user.type(screen.getByLabelText(/name/i), 'Bob');
      await user.type(screen.getByLabelText(/email/i), 'bob@example.com');
      await user.type(screen.getByLabelText(/password/i), 'Password123');
      await user.click(screen.getByRole('button', { name: /create account/i }));

      expect(await screen.findByRole('alert')).toHaveTextContent(
        /already registered/i
      );
    });
  });
});
