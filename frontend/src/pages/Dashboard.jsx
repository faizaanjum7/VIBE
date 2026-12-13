import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import * as eventsApi from '../api/events.js';
import { EventCard } from '../components/EventCard.jsx';
import { SearchFilters } from '../components/SearchFilters.jsx';
import { BookingModal } from '../components/BookingModal.jsx';
import { EVENT_CATEGORIES } from '../utils/categories.js';

const INITIAL_FILTERS = {
  name: '',
  venue: '',
  category: '',
  startDate: '',
  endDate: '',
  minPrice: '',
  maxPrice: '',
};

const TICKER_ITEMS = [
  'COMEDY',
  'THEATRE',
  'MATCH DAYS',
  'OPEN MICS',
  'ART FAIRS',
  'MOVIES',
  'GIGS',
  'CONFERENCES',
];

export function Dashboard() {
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [events, setEvents] = useState([]);
  const [filters, setFilters] = useState(INITIAL_FILTERS);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedEvent, setSelectedEvent] = useState(null);
  const [bookingNotice, setBookingNotice] = useState('');
  const [viewMode, setViewMode] = useState('grid');
  const [now] = useState(() => Date.now());

  const loadUpcoming = async () => {
    setLoading(true);
    setError('');
    try {
      const data = await eventsApi.getUpcomingEvents();
      setEvents(data.events || []);
    } catch (err) {
      setError(err?.message || 'Failed to load upcoming events');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;

    async function fetchInitial() {
      try {
        const data = await eventsApi.getUpcomingEvents();
        if (active) {
          setEvents(data.events || []);
        }
      } catch (err) {
        if (active) {
          setError(err?.message || 'Failed to load upcoming events');
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    fetchInitial();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!location.hash) return;
    const sectionId = location.hash.slice(1);
    document
      .getElementById(sectionId)
      ?.scrollIntoView?.({ behavior: 'smooth' });
  }, [location.hash]);

  const runSearch = async (nextFilters) => {
    setLoading(true);
    setError('');
    try {
      const hasAnyFilter = Object.values(nextFilters).some(
        (v) => String(v ?? '').trim() !== ''
      );
      const data = hasAnyFilter
        ? await eventsApi.searchEvents(nextFilters)
        : await eventsApi.getUpcomingEvents();
      setEvents(data.events || []);
    } catch (err) {
      setError(err?.message || 'Failed to search events');
    } finally {
      setLoading(false);
    }
  };

  const handleClearFilters = () => {
    setFilters(INITIAL_FILTERS);
    loadUpcoming();
  };

  const handleSelectCategory = (category) => {
    const nextFilters = { ...filters, category };
    setFilters(nextFilters);
    runSearch(nextFilters);
  };

  const handleHeroSearch = (e) => {
    e.preventDefault();
    runSearch(filters);
    document
      .getElementById('events-catalog')
      ?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleBookClick = (event) => {
    if (!isAuthenticated) {
      navigate('/login', { state: { from: { pathname: '/' } } });
      return;
    }
    setBookingNotice('');
    setSelectedEvent(event);
  };

  const handleBooked = ({ booking, event: updatedEvent }) => {
    setEvents((prev) =>
      prev.map((item) =>
        item.id === updatedEvent.id ? updatedEvent : item
      )
    );
    setSelectedEvent(null);
    setBookingNotice(
      `Booked ${booking.tickets} ticket(s) for ${updatedEvent.name} (₹${Number(
        booking.total_price
      ).toFixed(2)}).`
    );
  };

  const featuredSample = events[0];

  return (
    <div>
      {/* Hero Section */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 pt-10 pb-14 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
        <div className="lg:col-span-7 space-y-6">
          <p className="font-mono-label text-xs uppercase tracking-[0.2em] text-[#5C574F]">
            MOVIE &amp; EVENT TICKETS
          </p>

          <h1 className="font-display text-4xl sm:text-6xl leading-[0.95] tracking-tight uppercase">
            BOOK TICKETS
            <br />
            THAT FIT
            <br />
            YOUR{' '}
            <span className="inline-block bg-[#D1B263] px-3 py-0.5 border-2 border-[#181615] brutal-shadow-sm">
              VIBE
            </span>
          </h1>

          <p className="text-base sm:text-lg text-[#4B463F] max-w-lg">
            Movies, gigs, comedy and match days. Pick one, choose your tickets,
            done.
          </p>

          <div className="flex flex-wrap gap-3">
            <a
              href="#events-catalog"
              className="brutal-btn bg-[#B85332] text-white font-mono-label text-xs uppercase tracking-widest px-6 py-3"
            >
              BROWSE EVENTS
            </a>
            {isAuthenticated ? (
              <Link
                to="/my-bookings"
                className="brutal-btn bg-white text-[#181615] font-mono-label text-xs uppercase tracking-widest px-6 py-3"
              >
                MY BOOKINGS
              </Link>
            ) : (
              <Link
                to="/register"
                className="brutal-btn bg-white text-[#181615] font-mono-label text-xs uppercase tracking-widest px-6 py-3"
              >
                CREATE ACCOUNT
              </Link>
            )}
          </div>

          <form
            onSubmit={handleHeroSearch}
            className="flex flex-col sm:flex-row border-2 border-[#181615] brutal-shadow bg-white max-w-xl"
          >
            <input
              type="text"
              aria-label="Quick search"
              value={filters.name}
              onChange={(e) =>
                setFilters((prev) => ({ ...prev, name: e.target.value }))
              }
              placeholder="Search an event or venue"
              className="flex-1 px-4 py-3 text-sm focus:outline-none"
            />
            <select
              aria-label="Quick category filter"
              value={filters.category}
              onChange={(e) =>
                setFilters((prev) => ({ ...prev, category: e.target.value }))
              }
              className="sm:w-44 border-t-2 sm:border-t-0 sm:border-l-2 border-[#181615] px-3 py-3 font-mono-label text-xs uppercase bg-white focus:outline-none"
            >
              <option value="">ALL CATEGORIES</option>
              {EVENT_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat.toUpperCase()}
                </option>
              ))}
            </select>
            <button
              type="submit"
              className="bg-[#181615] text-[#F4F0E6] font-mono-label text-xs uppercase tracking-widest px-6 py-3 cursor-pointer"
            >
              SEARCH
            </button>
          </form>
        </div>

        {/* Admit One Ticket Stub */}
        <div className="lg:col-span-5 flex justify-center">
          <div className="relative w-full max-w-sm">
            <div className="absolute inset-0 translate-x-3 translate-y-4 rotate-2 bg-[#8EA48B] border-2 border-[#181615]" />
            <div className="relative -rotate-2 bg-white border-2 border-[#181615] p-6 brutal-shadow">
              <div className="flex justify-between items-center font-mono-label text-[11px] uppercase tracking-widest text-[#5C574F] mb-4">
                <span>VIBE.</span>
                <span>ADMIT ONE</span>
              </div>
              <h2 className="font-display text-2xl uppercase leading-tight mb-6">
                {featuredSample?.name || 'MIDNIGHT MONSOON'}
              </h2>
              <div className="border-t-2 border-dashed border-[#181615]/40 pt-4 space-y-2 font-mono-label text-xs">
                <div className="flex justify-between">
                  <span className="text-[#5C574F]">Venue</span>
                  <span className="font-bold truncate max-w-[180px]">
                    {featuredSample?.venue || 'Main Arena'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#5C574F]">Seats Left</span>
                  <span className="font-bold">
                    {featuredSample ? featuredSample.available_seats : 42}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#5C574F]">From</span>
                  <span className="font-bold">
                    ₹{featuredSample ? Number(featuredSample.price) : 220}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Ticker Bar */}
      <div className="bg-[#181615] text-[#F4F0E6] border-y-2 border-[#181615] py-2.5 overflow-hidden">
        <div className="max-w-6xl mx-auto px-4 flex flex-wrap justify-between gap-4 font-mono-label text-xs uppercase tracking-[0.2em]">
          {TICKER_ITEMS.map((item) => (
            <span key={item}>✦ {item}</span>
          ))}
        </div>
      </div>

      {/* How It Works */}
      <section
        id="how-it-works"
        className="scroll-mt-24 border-b-2 border-[#181615] bg-[#F4F0E6]"
      >
        <div className="max-w-6xl mx-auto grid grid-cols-1 md:grid-cols-3 divide-y-2 md:divide-y-0 md:divide-x-2 divide-[#181615]">
          <div className="p-6 flex items-start gap-4">
            <span className="font-display text-3xl text-[#B85332]">1</span>
            <div>
              <h3 className="font-display text-sm uppercase tracking-wide">
                PICK
              </h3>
              <p className="text-sm text-[#5C574F] mt-1">
                Browse upcoming movies, concerts, and live shows before signing
                in.
              </p>
            </div>
          </div>
          <div className="p-6 flex items-start gap-4">
            <span className="font-display text-3xl text-[#B85332]">2</span>
            <div>
              <h3 className="font-display text-sm uppercase tracking-wide">
                CHOOSE
              </h3>
              <p className="text-sm text-[#5C574F] mt-1">
                Filter by venue, date, or price and pick the exact number of
                tickets.
              </p>
            </div>
          </div>
          <div className="p-6 flex items-start gap-4">
            <span className="font-display text-3xl text-[#B85332]">3</span>
            <div>
              <h3 className="font-display text-sm uppercase tracking-wide">
                GO
              </h3>
              <p className="text-sm text-[#5C574F] mt-1">
                Confirm instantly with live seat locking and manage bookings
                anytime.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Catalog & Search Section */}
      <section
        id="events-catalog"
        className="scroll-mt-24 max-w-6xl mx-auto px-4 sm:px-6 py-12 space-y-8"
      >
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="font-mono-label text-xs uppercase tracking-widest text-[#B85332]">
              01 · UPCOMING LINEUP
            </p>
            <h2 className="font-display text-3xl sm:text-4xl uppercase tracking-tight mt-1">
              WHAT&apos;S YOUR VIBE?
            </h2>
            <p className="text-sm text-[#5C574F] mt-1">
              Search and filter upcoming events, then tap Book Tickets.
            </p>
          </div>

          <div className="flex border-2 border-[#181615] bg-white">
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              className={`px-4 py-1.5 font-mono-label text-xs uppercase cursor-pointer ${
                viewMode === 'grid'
                  ? 'bg-[#181615] text-[#F4F0E6]'
                  : 'bg-white text-[#181615]'
              }`}
            >
              Cards
            </button>
            <button
              type="button"
              onClick={() => setViewMode('list')}
              className={`px-4 py-1.5 font-mono-label text-xs uppercase border-l-2 border-[#181615] cursor-pointer ${
                viewMode === 'list'
                  ? 'bg-[#181615] text-[#F4F0E6]'
                  : 'bg-white text-[#181615]'
              }`}
            >
              Schedule
            </button>
          </div>
        </div>

        <SearchFilters
          filters={filters}
          onChange={setFilters}
          onApply={runSearch}
          onClear={handleClearFilters}
          onSelectCategory={handleSelectCategory}
          loading={loading}
        />

        {bookingNotice && (
          <div className="border-2 border-[#181615] bg-[#8EA48B]/35 p-4 flex flex-wrap items-center justify-between gap-3">
            <span className="text-sm font-medium">{bookingNotice}</span>
            <Link
              to="/my-bookings"
              className="brutal-btn bg-white px-4 py-1.5 font-mono-label text-xs uppercase"
            >
              View My Bookings
            </Link>
          </div>
        )}

        {error && (
          <div
            role="alert"
            className="border-2 border-[#181615] bg-[#B85332]/15 p-4 text-sm font-medium"
          >
            {error}
          </div>
        )}

        {loading ? (
          <div className="border-2 border-[#181615] bg-white p-12 text-center font-mono-label text-xs uppercase tracking-widest">
            Loading upcoming events...
          </div>
        ) : events.length === 0 ? (
          <div className="border-2 border-[#181615] bg-white p-12 text-center space-y-2">
            <p className="font-display text-xl uppercase">
              No matching events found
            </p>
            <p className="text-sm text-[#5C574F]">
              Try clearing your filters or check back soon for new shows.
            </p>
          </div>
        ) : viewMode === 'grid' ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {events.map((event, idx) => (
              <EventCard
                key={event.id}
                event={event}
                index={idx}
                onBook={handleBookClick}
              />
            ))}
          </div>
        ) : (
          <div className="border-y-2 border-[#181615] divide-y-2 divide-[#181615]">
            {events.map((event) => {
              const dt = new Date(event.event_date);
              const month = dt
                .toLocaleString('en-US', { month: 'short' })
                .toUpperCase();
              const day = String(dt.getDate()).padStart(2, '0');
              const weekday = dt
                .toLocaleString('en-US', { weekday: 'short' })
                .toUpperCase();
              const isSoldOut = Number(event.available_seats) <= 0;
              const hasStarted = dt.getTime() <= now;
              const isDisabled = isSoldOut || hasStarted;

              return (
                <div
                  key={event.id}
                  className="py-5 flex flex-wrap items-center justify-between gap-4"
                >
                  <div className="flex items-center gap-5">
                    <div className="w-16 border-2 border-[#181615] bg-white text-center">
                      <div className="bg-[#181615] text-[#F4F0E6] font-mono-label text-[10px] py-0.5">
                        {month}
                      </div>
                      <div className="font-display text-xl py-0.5">{day}</div>
                      <div className="font-mono-label text-[10px] border-t border-[#181615]/20 py-0.5">
                        {weekday}
                      </div>
                    </div>

                    <div>
                      <h3 className="font-display text-xl uppercase">
                        {event.name}
                      </h3>
                      <p className="text-sm text-[#5C574F]">{event.venue}</p>
                      <div className="mt-1.5 flex flex-wrap items-center gap-2">
                        <span className="inline-block border border-[#181615] bg-[#8EA48B]/40 px-2 py-0.5 font-mono-label text-[10px] uppercase">
                          {event.category}
                        </span>
                        <span className="font-mono-label text-xs text-[#5C574F]">
                          {event.available_seats} / {event.total_seats} seats left
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-5">
                    <div className="text-right">
                      <span className="block font-mono-label text-[10px] text-[#5C574F]">
                        from
                      </span>
                      <span className="font-display text-xl">
                        ₹{Number(event.price).toLocaleString('en-IN')}
                      </span>
                    </div>
                    <button
                      type="button"
                      disabled={isDisabled}
                      onClick={() => handleBookClick(event)}
                      className="brutal-btn bg-[#B85332] text-white font-mono-label text-xs uppercase tracking-widest px-5 py-2.5 cursor-pointer"
                    >
                      {isSoldOut
                        ? 'SOLD OUT'
                        : hasStarted
                          ? 'EVENT STARTED'
                          : 'BOOK TICKETS'}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {selectedEvent && (
        <BookingModal
          event={selectedEvent}
          onClose={() => setSelectedEvent(null)}
          onBooked={handleBooked}
        />
      )}
    </div>
  );
}
