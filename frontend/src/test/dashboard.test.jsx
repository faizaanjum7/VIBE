import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import { AuthProvider } from '../context/AuthContext.jsx';
import { Dashboard } from '../pages/Dashboard.jsx';
import { EventCard } from '../components/EventCard.jsx';
import { BookingModal } from '../components/BookingModal.jsx';
import * as authApi from '../api/auth.js';
import * as eventsApi from '../api/events.js';
import * as bookingsApi from '../api/bookings.js';

vi.mock('../api/auth.js', () => ({
  login: vi.fn(),
  register: vi.fn(),
  getMe: vi.fn(),
}));

vi.mock('../api/events.js', () => ({
  getUpcomingEvents: vi.fn(),
  searchEvents: vi.fn(),
}));

vi.mock('../api/bookings.js', () => ({
  bookEvent: vi.fn(),
}));

const futureDate = (days = 7) =>
  new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString();

const pastDate = (hours = 2) =>
  new Date(Date.now() - hours * 60 * 60 * 1000).toISOString();

const sampleEvents = [
  {
    id: 1,
    event_code: 'EVT-01',
    name: 'Midnight Monsoon',
    category: 'Movie',
    description: 'Opening night premiere',
    venue: 'Prithvi Screen, Mumbai',
    event_date: futureDate(5),
    total_seats: 100,
    available_seats: 42,
    price: 220,
  },
  {
    id: 2,
    event_code: 'EVT-02',
    name: 'Rooftop Jazz & Chai',
    category: 'Concert',
    description: 'Live acoustic sunset session',
    venue: 'Terrace Room, Bengaluru',
    event_date: futureDate(10),
    total_seats: 50,
    available_seats: 0,
    price: 499,
  },
  {
    id: 3,
    event_code: 'EVT-03',
    name: 'Already Started Show',
    category: 'Comedy',
    description: 'Doors closed',
    venue: 'Back Bench Club, Delhi',
    event_date: pastDate(3),
    total_seats: 30,
    available_seats: 10,
    price: 299,
  },
];

function renderDashboard(initialEntries = ['/']) {
  return render(
    <MemoryRouter initialEntries={initialEntries}>
      <AuthProvider>
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/login" element={<div>Login Page</div>} />
          <Route path="/my-bookings" element={<div>My Bookings Page</div>} />
        </Routes>
      </AuthProvider>
    </MemoryRouter>
  );
}

describe('Dashboard, EventCard, SearchFilters & BookingModal (Red -> Green)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
  });

  describe('Public Dashboard access', () => {
    it('loads and displays upcoming events even when user is not logged in', async () => {
      eventsApi.getUpcomingEvents.mockResolvedValueOnce({
        events: [sampleEvents[0], sampleEvents[1]],
      });

      renderDashboard();

      expect(await screen.findAllByText('Midnight Monsoon')).not.toHaveLength(0);
      expect(screen.getAllByText('Rooftop Jazz & Chai').length).toBeGreaterThan(0);
      expect(eventsApi.getUpcomingEvents).toHaveBeenCalledTimes(1);
    });

    it('redirects unauthenticated user to /login when clicking Book Tickets', async () => {
      eventsApi.getUpcomingEvents.mockResolvedValueOnce({
        events: [sampleEvents[0]],
      });

      const user = userEvent.setup();
      renderDashboard();

      const bookButtons = await screen.findAllByRole('button', {
        name: /book tickets/i,
      });
      await user.click(bookButtons[0]);

      expect(await screen.findByText('Login Page')).toBeInTheDocument();
    });
  });

  describe('EventCard book button states', () => {
    it('disables Book button when event is sold out', () => {
      render(
        <EventCard event={sampleEvents[1]} index={1} onBook={vi.fn()} />
      );

      const btn = screen.getByRole('button', { name: /sold out/i });
      expect(btn).toBeDisabled();
    });

    it('disables Book button when event has already started', () => {
      render(
        <EventCard event={sampleEvents[2]} index={2} onBook={vi.fn()} />
      );

      const btn = screen.getByRole('button', { name: /started/i });
      expect(btn).toBeDisabled();
    });

    it('renders matching poster image when event name matches and falls back otherwise', () => {
      const { rerender } = render(
        <EventCard
          event={{ ...sampleEvents[0], name: 'Avengers: Doomsday' }}
          index={0}
          onBook={vi.fn()}
        />
      );

      const poster = screen.getByRole('img', {
        name: /avengers: doomsday poster/i,
      });
      expect(poster).toBeInTheDocument();

      rerender(
        <EventCard event={sampleEvents[0]} index={0} onBook={vi.fn()} />
      );
      expect(screen.queryByRole('img')).not.toBeInTheDocument();
    });
  });

  describe('Search & Filters', () => {
    it('searches events with filters and resets back to all upcoming events', async () => {
      eventsApi.getUpcomingEvents
        .mockResolvedValueOnce({ events: [sampleEvents[0], sampleEvents[1]] })
        .mockResolvedValueOnce({ events: [sampleEvents[0], sampleEvents[1]] });
      eventsApi.searchEvents.mockResolvedValueOnce({
        events: [sampleEvents[1]],
      });

      const user = userEvent.setup();
      renderDashboard();

      await screen.findAllByText('Midnight Monsoon');

      await user.type(screen.getByLabelText(/event name/i), 'Jazz');
      await user.type(screen.getByLabelText(/venue/i), 'Bengaluru');
      await user.type(screen.getByLabelText(/min price/i), '300');
      await user.click(screen.getByRole('button', { name: /apply filters/i }));

      await waitFor(() => {
        expect(eventsApi.searchEvents).toHaveBeenCalledWith(
          expect.objectContaining({
            name: 'Jazz',
            venue: 'Bengaluru',
            minPrice: '300',
          })
        );
      });

      await user.click(screen.getByRole('button', { name: /clear/i }));
      await waitFor(() => {
        expect(eventsApi.getUpcomingEvents).toHaveBeenCalledTimes(2);
      });
    });
  });

  describe('BookingModal', () => {
    it('opens from Dashboard when authenticated, calculates total price, and submits booking', async () => {
      localStorage.setItem('vibe_token', 'user-jwt');
      authApi.getMe.mockResolvedValueOnce({
        user: { id: 1, name: 'Alice', email: 'alice@example.com', role: 'user' },
      });
      eventsApi.getUpcomingEvents.mockResolvedValueOnce({
        events: [sampleEvents[0]],
      });
      bookingsApi.bookEvent.mockResolvedValueOnce({
        booking: {
          id: 99,
          event_id: 1,
          tickets: 3,
          total_price: 660,
          status: 'confirmed',
        },
        event: {
          ...sampleEvents[0],
          available_seats: 39,
        },
      });

      const user = userEvent.setup();
      renderDashboard();

      const bookButtons = await screen.findAllByRole('button', {
        name: /book tickets/i,
      });
      await user.click(bookButtons[0]);

      const ticketInput = await screen.findByLabelText(/number of tickets/i);
      await user.clear(ticketInput);
      await user.type(ticketInput, '3');

      expect(screen.getByText(/660/)).toBeInTheDocument();

      await user.click(
        screen.getByRole('button', { name: /confirm booking/i })
      );

      await waitFor(() => {
        expect(bookingsApi.bookEvent).toHaveBeenCalledWith(1, 3);
      });

      expect(await screen.findByText(/39\s*\/\s*100/i)).toBeInTheDocument();
    });

    it('displays API error inside modal when booking fails', async () => {
      bookingsApi.bookEvent.mockRejectedValueOnce(
        new Error('Only 2 seat(s) available')
      );

      const user = userEvent.setup();
      render(
        <BookingModal
          event={sampleEvents[0]}
          onClose={vi.fn()}
          onBooked={vi.fn()}
        />
      );

      await user.click(
        screen.getByRole('button', { name: /confirm booking/i })
      );

      expect(await screen.findByRole('alert')).toHaveTextContent(
        /only 2 seat/i
      );
    });
  });
});
