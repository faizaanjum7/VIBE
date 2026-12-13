import { useState } from 'react';
import * as bookingsApi from '../api/bookings.js';
import { formatEventDate } from '../utils/date.js';

export function BookingModal({ event, onClose, onBooked }) {
  const [tickets, setTickets] = useState(1);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (!event) return null;

  const parsedTickets = Number(tickets);
  const isWholeValid =
    Number.isInteger(parsedTickets) &&
    parsedTickets >= 1 &&
    parsedTickets <= Number(event.available_seats);
  const totalPrice = isWholeValid
    ? (Number(event.price) * parsedTickets).toFixed(2)
    : '0.00';

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!isWholeValid) {
      setError(
        `Enter a whole number between 1 and ${event.available_seats}.`
      );
      return;
    }

    setSubmitting(true);
    try {
      const data = await bookingsApi.bookEvent(event.id, parsedTickets);
      onBooked?.(data);
    } catch (err) {
      setError(err?.message || 'Booking failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="booking-modal-title"
      className="fixed inset-0 z-50 bg-[#181615]/70 flex items-center justify-center p-4"
    >
      <div className="w-full max-w-md bg-[#F4F0E6] border-2 border-[#181615] brutal-shadow p-6 sm:p-8">
        <div className="flex items-start justify-between gap-4 mb-4">
          <div>
            <p className="font-mono-label text-[11px] uppercase tracking-[0.2em] text-[#B85332]">
              ADMIT ONE · {event.event_code}
            </p>
            <h2
              id="booking-modal-title"
              className="font-display text-2xl uppercase tracking-tight mt-1"
            >
              {event.name}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="border-2 border-[#181615] bg-white px-2.5 py-1 font-mono-label text-xs cursor-pointer"
          >
            ✕
          </button>
        </div>

        <div className="border-y-2 border-dashed border-[#181615]/40 py-3 mb-5 space-y-1 text-sm">
          <p className="font-medium">{event.venue}</p>
          <p className="font-mono-label text-xs text-[#5C574F]">
            {formatEventDate(event.event_date)}
          </p>
          <div className="flex justify-between font-mono-label text-xs pt-1">
            <span>AVAILABLE SEATS: {event.available_seats}</span>
            <span>PRICE: ₹{Number(event.price).toLocaleString('en-IN')}</span>
          </div>
        </div>

        {error && (
          <div
            role="alert"
            className="mb-4 border-2 border-[#181615] bg-[#B85332]/15 px-3.5 py-2.5 text-sm font-medium"
          >
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="booking-tickets"
              className="block font-mono-label text-xs uppercase tracking-wider mb-1.5"
            >
              Number of Tickets
            </label>
            <input
              id="booking-tickets"
              type="number"
              min={1}
              max={event.available_seats}
              step={1}
              required
              value={tickets}
              onChange={(e) => setTickets(e.target.value)}
              className="w-full border-2 border-[#181615] bg-white px-3.5 py-2.5 text-base font-mono-label focus:outline-none"
            />
          </div>

          <div className="border-2 border-[#181615] bg-white p-4 flex items-center justify-between">
            <span className="font-mono-label text-xs uppercase tracking-widest text-[#5C574F]">
              Total Payable
            </span>
            <span className="font-display text-2xl">₹{totalPrice}</span>
          </div>

          <div className="flex gap-3 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 brutal-btn bg-white text-[#181615] font-mono-label text-xs uppercase tracking-widest py-3 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="flex-1 brutal-btn bg-[#B85332] text-white font-mono-label text-xs uppercase tracking-widest py-3 cursor-pointer"
            >
              {submitting ? 'Booking...' : 'Confirm Booking'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
