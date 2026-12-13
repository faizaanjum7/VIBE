import { useState } from 'react';

export function AddSeatsForm({
  eventId,
  eventName = '',
  onAddSeats,
  submitting = false,
}) {
  const [seats, setSeats] = useState(10);
  const [confirming, setConfirming] = useState(false);

  const count = Number(seats);
  const isValidCount = Number.isInteger(count) && count >= 1;

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!isValidCount) return;
    setConfirming(true);
  };

  const handleConfirm = async () => {
    if (!isValidCount) return;
    setConfirming(false);
    await onAddSeats(eventId, count);
  };

  return (
    <>
      <form onSubmit={handleSubmit} className="flex items-end gap-2">
        <div>
          <label
            htmlFor={`add-seats-${eventId}`}
            className="block font-mono-label text-[10px] uppercase tracking-wider mb-1 text-[#5C574F]"
          >
            Add Seats
          </label>
          <input
            id={`add-seats-${eventId}`}
            type="number"
            min={1}
            step={1}
            required
            value={seats}
            onChange={(e) => setSeats(e.target.value)}
            className="w-20 border-2 border-[#181615] bg-[#F4F0E6]/40 px-2 py-1.5 text-xs font-mono-label focus:outline-none focus:bg-white"
          />
        </div>
        <button
          type="submit"
          disabled={submitting}
          className="brutal-btn bg-[#D1B263] text-[#181615] font-mono-label text-[11px] uppercase tracking-wider px-3 py-1.5 cursor-pointer"
        >
          + Add Seats
        </button>
      </form>

      {confirming && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby={`add-seats-dialog-title-${eventId}`}
          className="fixed inset-0 z-50 bg-[#181615]/70 flex items-center justify-center p-4"
        >
          <div className="w-full max-w-sm bg-[#F4F0E6] border-2 border-[#181615] brutal-shadow p-6 space-y-4">
            <div>
              <p className="font-mono-label text-[11px] uppercase tracking-[0.2em] text-[#B85332]">
                CONFIRM SEATS
              </p>
              <h3
                id={`add-seats-dialog-title-${eventId}`}
                className="font-display text-2xl uppercase tracking-tight mt-1"
              >
                ADD {count} SEAT{count === 1 ? '' : 'S'}?
              </h3>
              <p className="text-sm text-[#5C574F] mt-2">
                Add {count} seat{count === 1 ? '' : 's'}
                {eventName ? ` to ${eventName}` : ''}? This will increase both
                total and available seats.
              </p>
            </div>

            <div className="flex gap-3 pt-1">
              <button
                type="button"
                onClick={() => setConfirming(false)}
                className="flex-1 brutal-btn bg-white text-[#181615] font-mono-label text-xs uppercase tracking-widest py-2.5 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={handleConfirm}
                className="flex-1 brutal-btn bg-[#B85332] text-white font-mono-label text-xs uppercase tracking-widest py-2.5 cursor-pointer"
              >
                Confirm Add Seats
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
