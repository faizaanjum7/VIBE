import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { AuthProvider } from '../context/AuthContext.jsx';
import { MyBookings } from '../pages/MyBookings.jsx';
import { BookingItem } from '../components/BookingItem.jsx';
import * as authApi from '../api/auth.js';
import * as bookingsApi from '../api/bookings.js';

vi.mock('../api/auth.js', () => ({
  login: vi.fn(),
  register: vi.fn(),
  getMe: vi.fn(),
}));

vi.mock('../api/bookings.js', () => ({
  getMyBookings: vi.fn(),
  cancelBooking: vi.fn(),
  bookEvent: vi.fn(),
}));

const futureDate = (days = 5) =>
  new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString();

const pastDate = (hours = 2) =>
  new Date(Date.now() - hours * 60 * 60 * 1000).toISOString();

const sampleBookings = [
  {
    id: 10,
    event_id: 1,
    event_code: 'EVT-UP',
    event_name: 'Midnight Monsoon',
    category: 'Movie',
    venue: 'Prithvi Screen, Mumbai',
    event_date: futureDate(4),
    tickets: 2,
    total_price: 440,
    status: 'confirmed',
    booked_at: new Date().toISOString(),
  },
  {
    id: 11,
    event_id: 2,
    event_code: 'EVT-CAN',
    event_name: 'Cancelled Comedy Night',
    category: 'Comedy',
    venue: 'Back Bench Club',
    event_date: futureDate(6),
    tickets: 1,
    total_price: 299,
    status: 'cancelled',
    booked_at: new Date().toISOString(),
  },
  {
    id: 12,
    event_id: 3,
    event_code: 'EVT-PAST',
    event_name: 'Past Gig',
    category: 'Concert',
    venue: 'Old Mill',
    event_date: pastDate(3),
    tickets: 3,
    total_price: 1500,
    status: 'confirmed',
    booked_at: new Date().toISOString(),
  },
];

describe('MyBookings & BookingItem (Red -> Green)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.setItem('vibe_token', 'user-jwt');
    authApi.getMe.mockResolvedValue({
      user: { id: 1, name: 'Alice', email: 'alice@example.com', role: 'user' },
    });
  });

  describe('BookingItem cancel button visibility', () => {
    it('shows an enabled Cancel button only for confirmed upcoming bookings', () => {
      const { rerender } = render(
        <BookingItem booking={sampleBookings[0]} onCancel={vi.fn()} />
      );
      expect(
        screen.getByRole('button', { name: /cancel booking/i })
      ).toBeEnabled();

      rerender(<BookingItem booking={sampleBookings[1]} onCancel={vi.fn()} />);
      expect(
        screen.queryByRole('button', { name: /cancel booking/i })
      ).not.toBeInTheDocument();

      rerender(<BookingItem booking={sampleBookings[2]} onCancel={vi.fn()} />);
      expect(
        screen.queryByRole('button', { name: /cancel booking/i })
      ).not.toBeInTheDocument();
    });
  });

  describe('MyBookings page', () => {
    it('renders the user bookings and cancels a cancellable booking', async () => {
      bookingsApi.getMyBookings.mockResolvedValueOnce({
        bookings: sampleBookings,
      });
      bookingsApi.cancelBooking.mockResolvedValueOnce({
        booking: { ...sampleBookings[0], status: 'cancelled' },
      });

      const user = userEvent.setup();
      render(
        <MemoryRouter>
          <AuthProvider>
            <MyBookings />
          </AuthProvider>
        </MemoryRouter>
      );

      expect(await screen.findByText('Midnight Monsoon')).toBeInTheDocument();
      expect(screen.getByText('Cancelled Comedy Night')).toBeInTheDocument();
      expect(screen.getByText('Past Gig')).toBeInTheDocument();

      const cancelButtons = screen.getAllByRole('button', {
        name: /cancel booking/i,
      });
      expect(cancelButtons).toHaveLength(1);

      await user.click(cancelButtons[0]);

      expect(screen.getByRole('dialog')).toBeInTheDocument();
      expect(bookingsApi.cancelBooking).not.toHaveBeenCalled();

      await user.click(screen.getByRole('button', { name: /keep booking/i }));
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
      expect(bookingsApi.cancelBooking).not.toHaveBeenCalled();

      await user.click(
        screen.getByRole('button', { name: /cancel booking/i })
      );
      await user.click(
        screen.getByRole('button', { name: /confirm cancel/i })
      );

      await waitFor(() => {
        expect(bookingsApi.cancelBooking).toHaveBeenCalledWith(10);
      });

      await waitFor(() => {
        expect(
          screen.queryByRole('button', { name: /cancel booking/i })
        ).not.toBeInTheDocument();
      });
    });

    it('renders empty state when user has no bookings', async () => {
      bookingsApi.getMyBookings.mockResolvedValueOnce({ bookings: [] });

      render(
        <MemoryRouter>
          <AuthProvider>
            <MyBookings />
          </AuthProvider>
        </MemoryRouter>
      );

      expect(await screen.findByText(/no bookings yet/i)).toBeInTheDocument();
    });

    it('displays an error alert if cancellation fails', async () => {
      bookingsApi.getMyBookings.mockResolvedValueOnce({
        bookings: [sampleBookings[0]],
      });
      bookingsApi.cancelBooking.mockRejectedValueOnce(
        new Error('Cannot cancel booking after the event has started')
      );

      const user = userEvent.setup();
      render(
        <MemoryRouter>
          <AuthProvider>
            <MyBookings />
          </AuthProvider>
        </MemoryRouter>
      );

      const btn = await screen.findByRole('button', {
        name: /cancel booking/i,
      });
      await user.click(btn);
      await user.click(
        screen.getByRole('button', { name: /confirm cancel/i })
      );

      expect(await screen.findByRole('alert')).toHaveTextContent(
        /after the event has started/i
      );
    });
  });
});
