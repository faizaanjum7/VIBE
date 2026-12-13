import { useState } from 'react';
import { formatEventDate } from '../utils/date.js';
import { ConfirmDialog } from './ConfirmDialog.jsx';

export function BookingItem({ booking, onCancel, cancelling = false }) {
  const [now] = useState(() => Date.now());
  const [confirming, setConfirming] = useState(false);
  const isConfirmed = booking.status === 'confirmed';
  const isUpcoming = new Date(booking.event_date).getTime() > now;
  const isCancellable = isConfirmed && isUpcoming;

  const handleConfirmCancel = () => {
    setConfirming(false);
    onCancel?.(booking.id);
  };

  return (
    <>
      <article className="border-2 border-[#181615] bg-white brutal-shadow p-5 flex flex-col md:flex-row md:items-center justify-between gap-5">
      <div className="space-y-2">
        <div className="flex flex-wrap items-center gap-2 font-mono-label text-[11px] uppercase tracking-widest">
          <span className="border border-[#181615] bg-[#F4F0E6] px-2 py-0.5">
            {booking.event_code}
          </span>
          {booking.category && (
            <span className="border border-[#181615] bg-[#D1B263]/50 px-2 py-0.5">
              {booking.category}
            </span>
          )}
          <span
            className={`border border-[#181615] px-2 py-0.5 font-bold ${
              isConfirmed
                ? 'bg-[#8EA48B] text-[#181615]'
                : 'bg-[#181615]/10 text-[#5C574F]'
            }`}
          >
            {booking.status}
          </span>
        </div>

        <h2 className="font-display text-2xl uppercase tracking-tight">
          {booking.event_name}
        </h2>

        <div className="text-sm text-[#5C574F] space-y-0.5">
          <p>{booking.venue}</p>
          <p className="font-mono-label text-xs">
            {formatEventDate(booking.event_date)}
          </p>
        </div>
      </div>

      <div className="flex flex-wrap md:flex-col items-center md:items-end justify-between gap-3 border-t-2 md:border-t-0 md:border-l-2 border-dashed border-[#181615]/30 pt-4 md:pt-0 md:pl-6">
        <div className="md:text-right">
          <p className="font-mono-label text-xs uppercase text-[#5C574F]">
            {booking.tickets} {booking.tickets === 1 ? 'Ticket' : 'Tickets'}
          </p>
          <p className="font-display text-2xl">
            ₹{Number(booking.total_price).toLocaleString('en-IN')}
          </p>
        </div>

        {isCancellable && (
          <button
            type="button"
            disabled={cancelling}
            onClick={() => setConfirming(true)}
            className="brutal-btn bg-[#B85332] text-white font-mono-label text-xs uppercase tracking-widest px-4 py-2 cursor-pointer"
          >
            {cancelling ? 'Cancelling...' : 'Cancel Booking'}
          </button>
        )}
      </div>
    </article>

      <ConfirmDialog
        open={confirming}
        titleId={`cancel-booking-dialog-title-${booking.id}`}
        eyebrow="CONFIRM CANCELLATION"
        title="CANCEL BOOKING?"
        message={`Cancel ${booking.tickets} ticket${
          booking.tickets === 1 ? '' : 's'
        } for "${booking.event_name}"? Your reserved seats will be released.`}
        cancelLabel="Keep Booking"
        confirmLabel="Confirm Cancel"
        disabled={cancelling}
        onCancel={() => setConfirming(false)}
        onConfirm={handleConfirmCancel}
      />
    </>
  );
}
