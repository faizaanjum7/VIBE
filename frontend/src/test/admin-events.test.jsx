import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { AuthProvider } from '../context/AuthContext.jsx';
import { AdminEvents } from '../pages/AdminEvents.jsx';
import * as authApi from '../api/auth.js';
import * as eventsApi from '../api/events.js';

vi.mock('../api/auth.js', () => ({
  login: vi.fn(),
  register: vi.fn(),
  getMe: vi.fn(),
}));

vi.mock('../api/events.js', () => ({
  getUpcomingEvents: vi.fn(),
  createEvent: vi.fn(),
  updateEvent: vi.fn(),
  deleteEvent: vi.fn(),
  addEventSeats: vi.fn(),
}));

const futureDate = '2027-06-15T19:00';

const initialEvents = [
  {
    id: 1,
    event_code: 'EVT-101',
    name: 'Thunder Road Rock',
    category: 'Concert',
    description: 'Live rock show',
    venue: 'Garrison Grounds, Pune',
    event_date: '2027-06-15T19:00:00.000Z',
    total_seats: 100,
    available_seats: 80,
    price: 999,
  },
];

describe('AdminEvents, EventForm & AddSeatsForm (Red -> Green)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.setItem('vibe_token', 'admin-jwt');
    authApi.getMe.mockResolvedValue({
      user: { id: 1, name: 'Admin', email: 'admin@example.com', role: 'admin' },
    });
  });

  function renderAdminEvents() {
    return render(
      <MemoryRouter>
        <AuthProvider>
          <AdminEvents />
        </AuthProvider>
      </MemoryRouter>
    );
  }

  it('creates a new event via EventForm', async () => {
    eventsApi.getUpcomingEvents.mockResolvedValueOnce({ events: [] });
    eventsApi.createEvent.mockResolvedValueOnce({
      event: {
        id: 2,
        event_code: 'EVT-NEW',
        name: 'Indie Film Night',
        category: 'Movie',
        description: 'Director Q&A',
        venue: 'Prithvi Stage',
        event_date: '2027-06-15T19:00:00.000Z',
        total_seats: 50,
        available_seats: 50,
        price: 350,
      },
    });

    const user = userEvent.setup();
    renderAdminEvents();

    await screen.findByText(/manage events/i);

    await user.type(screen.getByLabelText(/event code/i), 'EVT-NEW');
    await user.type(screen.getByLabelText(/event name/i), 'Indie Film Night');
    await user.selectOptions(screen.getByLabelText(/category/i), 'Movie');
    await user.type(screen.getByLabelText(/venue/i), 'Prithvi Stage');
    await user.type(screen.getByLabelText(/event date/i), futureDate);
    await user.clear(screen.getByLabelText(/total seats/i));
    await user.type(screen.getByLabelText(/total seats/i), '50');
    await user.clear(screen.getByLabelText(/price/i));
    await user.type(screen.getByLabelText(/price/i), '350');
    await user.type(screen.getByLabelText(/description/i), 'Director Q&A');

    await user.click(screen.getByRole('button', { name: /create event/i }));

    await waitFor(() => {
      expect(eventsApi.createEvent).toHaveBeenCalledWith(
        expect.objectContaining({
          event_code: 'EVT-NEW',
          name: 'Indie Film Night',
          category: 'Movie',
          venue: 'Prithvi Stage',
          total_seats: 50,
          price: 350,
        })
      );
    });

    expect(await screen.findByText('Indie Film Night')).toBeInTheDocument();
  });

  it('updates an existing event and adds seats', async () => {
    eventsApi.getUpcomingEvents.mockResolvedValueOnce({
      events: initialEvents,
    });
    eventsApi.updateEvent.mockResolvedValueOnce({
      event: {
        ...initialEvents[0],
        name: 'Thunder Road Updated',
      },
    });
    eventsApi.addEventSeats.mockResolvedValueOnce({
      event: {
        ...initialEvents[0],
        name: 'Thunder Road Updated',
        total_seats: 125,
        available_seats: 105,
      },
    });

    const user = userEvent.setup();
    renderAdminEvents();

    expect(await screen.findByText('Thunder Road Rock')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /edit/i }));
    const nameInput = screen.getByLabelText(/event name/i);
    await user.clear(nameInput);
    await user.type(nameInput, 'Thunder Road Updated');
    await user.click(screen.getByRole('button', { name: /save changes/i }));

    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(eventsApi.updateEvent).not.toHaveBeenCalled();

    await user.click(screen.getByRole('button', { name: /^cancel$/i }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(eventsApi.updateEvent).not.toHaveBeenCalled();

    await user.click(screen.getByRole('button', { name: /save changes/i }));
    await user.click(screen.getByRole('button', { name: /confirm update/i }));

    await waitFor(() => {
      expect(eventsApi.updateEvent).toHaveBeenCalledWith(
        1,
        expect.objectContaining({ name: 'Thunder Road Updated' })
      );
    });
    expect(
      await screen.findByText('Thunder Road Updated')
    ).toBeInTheDocument();

    const seatsInput = screen.getByLabelText(/add seats/i);
    await user.clear(seatsInput);
    await user.type(seatsInput, '25');
    await user.click(screen.getByRole('button', { name: /\+ add seats/i }));

    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(eventsApi.addEventSeats).not.toHaveBeenCalled();

    await user.click(screen.getByRole('button', { name: /^cancel$/i }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(eventsApi.addEventSeats).not.toHaveBeenCalled();

    await user.click(screen.getByRole('button', { name: /\+ add seats/i }));
    await user.click(
      screen.getByRole('button', { name: /confirm add seats/i })
    );

    await waitFor(() => {
      expect(eventsApi.addEventSeats).toHaveBeenCalledWith(1, 25);
    });
    expect(await screen.findByText(/105\s*\/\s*125/i)).toBeInTheDocument();
  });

  it('requires confirmation before deleting an event', async () => {
    eventsApi.getUpcomingEvents.mockResolvedValueOnce({
      events: initialEvents,
    });
    eventsApi.deleteEvent.mockResolvedValueOnce({ message: 'Event deleted' });

    const user = userEvent.setup();
    renderAdminEvents();

    expect(await screen.findByText('Thunder Road Rock')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /delete/i }));

    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(eventsApi.deleteEvent).not.toHaveBeenCalled();

    await user.click(screen.getByRole('button', { name: /^cancel$/i }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(eventsApi.deleteEvent).not.toHaveBeenCalled();

    await user.click(screen.getByRole('button', { name: /delete/i }));
    await user.click(screen.getByRole('button', { name: /confirm delete/i }));

    await waitFor(() => {
      expect(eventsApi.deleteEvent).toHaveBeenCalledWith(1);
    });
    await waitFor(() => {
      expect(screen.queryByText('Thunder Road Rock')).not.toBeInTheDocument();
    });
  });

  it('clears the Add New Event form when Cancel Add is clicked', async () => {
    eventsApi.getUpcomingEvents.mockResolvedValueOnce({ events: [] });

    const user = userEvent.setup();
    renderAdminEvents();

    await screen.findByText(/manage events/i);

    const codeInput = screen.getByLabelText(/event code/i);
    const nameInput = screen.getByLabelText(/event name/i);
    const categorySelect = screen.getByLabelText(/category/i);
    const venueInput = screen.getByLabelText(/venue/i);

    await user.type(codeInput, 'EVT-DRAFT');
    await user.type(nameInput, 'Draft Show');
    await user.selectOptions(categorySelect, 'Comedy');
    await user.type(venueInput, 'Studio 9');

    await user.click(screen.getByRole('button', { name: /cancel add/i }));

    expect(codeInput).toHaveValue('');
    expect(nameInput).toHaveValue('');
    expect(categorySelect).toHaveValue('');
    expect(venueInput).toHaveValue('');
  });
});
