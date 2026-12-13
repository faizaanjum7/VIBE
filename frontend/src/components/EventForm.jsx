import { useState } from 'react';
import { EVENT_CATEGORIES } from '../utils/categories.js';
import { ConfirmDialog } from './ConfirmDialog.jsx';

function toDateTimeLocalValue(isoString) {
  if (!isoString) return '';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '';
  const pad = (n) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(
    date.getDate()
  )}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function EventForm({
  initialEvent = null,
  onSubmit,
  onCancelEdit,
  submitting = false,
}) {
  const isEditing = Boolean(initialEvent);

  const [eventCode, setEventCode] = useState(initialEvent?.event_code || '');
  const [name, setName] = useState(initialEvent?.name || '');
  const [category, setCategory] = useState(initialEvent?.category || '');
  const [venue, setVenue] = useState(initialEvent?.venue || '');
  const [eventDate, setEventDate] = useState(
    toDateTimeLocalValue(initialEvent?.event_date)
  );
  const [totalSeats, setTotalSeats] = useState(
    initialEvent?.total_seats ?? 100
  );
  const [price, setPrice] = useState(initialEvent?.price ?? 0);
  const [description, setDescription] = useState(
    initialEvent?.description || ''
  );
  const [pendingUpdatePayload, setPendingUpdatePayload] = useState(null);

  const buildPayload = () => ({
    event_code: eventCode.trim(),
    name: name.trim(),
    category: category.trim(),
    venue: venue.trim(),
    event_date: new Date(eventDate).toISOString(),
    total_seats: Number(totalSeats),
    price: Number(price),
    description: description.trim() || null,
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    const payload = buildPayload();
    if (isEditing) {
      setPendingUpdatePayload(payload);
      return;
    }
    onSubmit(payload);
  };

  const handleConfirmUpdate = () => {
    if (!pendingUpdatePayload) return;
    const payload = pendingUpdatePayload;
    setPendingUpdatePayload(null);
    onSubmit(payload);
  };

  const handleResetAdd = () => {
    setEventCode('');
    setName('');
    setCategory('');
    setVenue('');
    setEventDate('');
    setTotalSeats(100);
    setPrice(0);
    setDescription('');
  };

  return (
    <>
      <form
        onSubmit={handleSubmit}
        className="border-2 border-[#181615] bg-white brutal-shadow p-6 space-y-4"
      >
      <div className="flex items-center justify-between border-b-2 border-[#181615] pb-3">
        <h2 className="font-display text-xl uppercase">
          {isEditing ? `Edit: ${initialEvent.name}` : 'Add New Event'}
        </h2>
        {isEditing ? (
          <button
            type="button"
            onClick={onCancelEdit}
            className="font-mono-label text-xs uppercase underline cursor-pointer"
          >
            Cancel Edit
          </button>
        ) : (
          <button
            type="button"
            onClick={handleResetAdd}
            className="font-mono-label text-xs uppercase underline cursor-pointer"
          >
            Cancel Add
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label
            htmlFor="event-code"
            className="block font-mono-label text-xs uppercase tracking-wider mb-1"
          >
            Event Code
          </label>
          <input
            id="event-code"
            type="text"
            required
            value={eventCode}
            onChange={(e) => setEventCode(e.target.value)}
            placeholder="EVT-2027-01"
            className="w-full border-2 border-[#181615] bg-[#F4F0E6]/40 px-3 py-2 text-sm focus:outline-none focus:bg-white"
          />
        </div>

        <div>
          <label
            htmlFor="event-name"
            className="block font-mono-label text-xs uppercase tracking-wider mb-1"
          >
            Event Name
          </label>
          <input
            id="event-name"
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Midnight Monsoon"
            className="w-full border-2 border-[#181615] bg-[#F4F0E6]/40 px-3 py-2 text-sm focus:outline-none focus:bg-white"
          />
        </div>

        <div>
          <label
            htmlFor="event-category"
            className="block font-mono-label text-xs uppercase tracking-wider mb-1"
          >
            Category
          </label>
          <select
            id="event-category"
            required
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="w-full border-2 border-[#181615] bg-[#F4F0E6]/40 px-3 py-2 text-sm focus:outline-none focus:bg-white"
          >
            <option value="">Select category...</option>
            {(initialEvent?.category &&
            !EVENT_CATEGORIES.includes(initialEvent.category)
              ? [initialEvent.category, ...EVENT_CATEGORIES]
              : EVENT_CATEGORIES
            ).map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="event-venue"
            className="block font-mono-label text-xs uppercase tracking-wider mb-1"
          >
            Venue
          </label>
          <input
            id="event-venue"
            type="text"
            required
            value={venue}
            onChange={(e) => setVenue(e.target.value)}
            placeholder="Main Arena, Mumbai"
            className="w-full border-2 border-[#181615] bg-[#F4F0E6]/40 px-3 py-2 text-sm focus:outline-none focus:bg-white"
          />
        </div>

        <div>
          <label
            htmlFor="event-date"
            className="block font-mono-label text-xs uppercase tracking-wider mb-1"
          >
            Event Date
          </label>
          <input
            id="event-date"
            type="datetime-local"
            required
            value={eventDate}
            onChange={(e) => setEventDate(e.target.value)}
            className="w-full border-2 border-[#181615] bg-[#F4F0E6]/40 px-3 py-2 text-sm focus:outline-none focus:bg-white"
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label
              htmlFor="event-total-seats"
              className="block font-mono-label text-xs uppercase tracking-wider mb-1"
            >
              Total Seats
            </label>
            <input
              id="event-total-seats"
              type="number"
              min={1}
              step={1}
              required
              value={totalSeats}
              onChange={(e) => setTotalSeats(e.target.value)}
              className="w-full border-2 border-[#181615] bg-[#F4F0E6]/40 px-3 py-2 text-sm focus:outline-none focus:bg-white"
            />
          </div>

          <div>
            <label
              htmlFor="event-price"
              className="block font-mono-label text-xs uppercase tracking-wider mb-1"
            >
              Price (₹)
            </label>
            <input
              id="event-price"
              type="number"
              min={0}
              step="0.01"
              required
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              className="w-full border-2 border-[#181615] bg-[#F4F0E6]/40 px-3 py-2 text-sm focus:outline-none focus:bg-white"
            />
          </div>
        </div>
      </div>

      <div>
        <label
          htmlFor="event-description"
          className="block font-mono-label text-xs uppercase tracking-wider mb-1"
        >
          Description
        </label>
        <textarea
          id="event-description"
          rows={2}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Optional details about the show..."
          className="w-full border-2 border-[#181615] bg-[#F4F0E6]/40 px-3 py-2 text-sm focus:outline-none focus:bg-white"
        />
      </div>

        <button
          type="submit"
          disabled={submitting}
          className="w-full brutal-btn bg-[#B85332] text-white font-mono-label text-xs uppercase tracking-widest py-3 cursor-pointer"
        >
          {submitting
            ? 'Saving...'
            : isEditing
              ? 'Save Changes'
              : 'Create Event'}
        </button>
      </form>

      <ConfirmDialog
        open={Boolean(pendingUpdatePayload)}
        titleId="update-event-dialog-title"
        eyebrow="CONFIRM UPDATE"
        title="UPDATE EVENT?"
        message={`Save changes to "${pendingUpdatePayload?.name || initialEvent?.name || ''}"?`}
        cancelLabel="Cancel"
        confirmLabel="Confirm Update"
        disabled={submitting}
        onCancel={() => setPendingUpdatePayload(null)}
        onConfirm={handleConfirmUpdate}
      />
    </>
  );
}
