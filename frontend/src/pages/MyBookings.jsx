import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import * as bookingsApi from '../api/bookings.js';
import { BookingItem } from '../components/BookingItem.jsx';

export function MyBookings() {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [cancellingId, setCancellingId] = useState(null);

  useEffect(() => {
    let active = true;

    async function fetchBookings() {
      setLoading(true);
      setError('');
      try {
        const data = await bookingsApi.getMyBookings();
        if (active) {
          setBookings(data.bookings || []);
        }
      } catch (err) {
        if (active) {
          setError(err?.message || 'Failed to load bookings');
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    fetchBookings();
    return () => {
      active = false;
    };
  }, []);

  const handleCancel = async (bookingId) => {
    setError('');
    setCancellingId(bookingId);
    try {
      const data = await bookingsApi.cancelBooking(bookingId);
      setBookings((prev) =>
        prev.map((item) =>
          item.id === bookingId
            ? { ...item, status: data.booking?.status || 'cancelled' }
            : item
        )
      );
    } catch (err) {
      setError(err?.message || 'Failed to cancel booking');
    } finally {
      setCancellingId(null);
    }
  };

  return (
    <section className="max-w-5xl mx-auto px-4 sm:px-6 py-10 space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b-2 border-[#181615] pb-5">
        <div>
          <p className="font-mono-label text-xs uppercase tracking-widest text-[#B85332]">
            YOUR TICKET STUBS
          </p>
          <h1 className="font-display text-3xl sm:text-4xl uppercase tracking-tight mt-1">
            MY BOOKINGS
          </h1>
        </div>
        <Link
          to="/"
          className="brutal-btn bg-white px-4 py-2 font-mono-label text-xs uppercase tracking-widest"
        >
          Browse Events
        </Link>
      </div>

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
          Loading your bookings...
        </div>
      ) : bookings.length === 0 ? (
        <div className="border-2 border-[#181615] bg-white brutal-shadow p-12 text-center space-y-4">
          <p className="font-display text-2xl uppercase">No bookings yet</p>
          <p className="text-sm text-[#5C574F]">
            Explore upcoming events and reserve your first seat.
          </p>
          <Link
            to="/"
            className="inline-block brutal-btn bg-[#B85332] text-white font-mono-label text-xs uppercase tracking-widest px-6 py-2.5"
          >
            Find an Event
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {bookings.map((booking) => (
            <BookingItem
              key={booking.id}
              booking={booking}
              onCancel={handleCancel}
              cancelling={cancellingId === booking.id}
            />
          ))}
        </div>
      )}
    </section>
  );
}
