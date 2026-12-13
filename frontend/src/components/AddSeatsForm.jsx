import { useState } from 'react';

export function AddSeatsForm({ eventId, onAddSeats, submitting = false }) {
  const [seats, setSeats] = useState(10);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const count = Number(seats);
    if (!Number.isInteger(count) || count < 1) return;
    await onAddSeats(eventId, count);
  };

  return (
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
  );
}
