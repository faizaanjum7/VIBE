import { useEffect, useState } from 'react';
import * as eventsApi from '../api/events.js';
import { EventForm } from '../components/EventForm.jsx';
import { AddSeatsForm } from '../components/AddSeatsForm.jsx';
import { ConfirmDialog } from '../components/ConfirmDialog.jsx';
import { formatEventDate } from '../utils/date.js';

export function AdminEvents() {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [editingEvent, setEditingEvent] = useState(null);
  const [deletingEvent, setDeletingEvent] = useState(null);
  const [formKey, setFormKey] = useState(0);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  useEffect(() => {
    let active = true;

    async function loadEvents() {
      setLoading(true);
      setError('');
      try {
        const data = await eventsApi.getUpcomingEvents();
        if (active) {
          setEvents(data.events || []);
        }
      } catch (err) {
        if (active) {
          setError(err?.message || 'Failed to load events');
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadEvents();
    return () => {
      active = false;
    };
  }, []);

  const handleFormSubmit = async (payload) => {
    setError('');
    setNotice('');
    setSubmitting(true);
    try {
      if (editingEvent) {
        const data = await eventsApi.updateEvent(editingEvent.id, payload);
        setEvents((prev) =>
          prev.map((ev) => (ev.id === editingEvent.id ? data.event : ev))
        );
        setNotice(`Updated "${data.event.name}".`);
        setEditingEvent(null);
      } else {
        const data = await eventsApi.createEvent(payload);
        setEvents((prev) => [...prev, data.event]);
        setNotice(`Created "${data.event.name}".`);
      }
      setFormKey((k) => k + 1);
    } catch (err) {
      setError(err?.message || 'Failed to save event');
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deletingEvent) return;
    const target = deletingEvent;
    setDeletingEvent(null);
    setError('');
    setNotice('');
    try {
      await eventsApi.deleteEvent(target.id);
      setEvents((prev) => prev.filter((item) => item.id !== target.id));
      if (editingEvent?.id === target.id) {
        setEditingEvent(null);
      }
      setNotice(`Deleted "${target.name}".`);
    } catch (err) {
      setError(err?.message || 'Failed to delete event');
    }
  };

  const handleAddSeats = async (eventId, seats) => {
    setError('');
    setNotice('');
    try {
      const data = await eventsApi.addEventSeats(eventId, seats);
      setEvents((prev) =>
        prev.map((item) => (item.id === eventId ? data.event : item))
      );
      setNotice(`Added ${seats} seat(s) to "${data.event.name}".`);
    } catch (err) {
      setError(err?.message || 'Failed to add seats');
    }
  };

  return (
    <section className="max-w-6xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      <div className="border-b-2 border-[#181615] pb-5">
        <p className="font-mono-label text-xs uppercase tracking-widest text-[#B85332]">
          ADMIN CONSOLE
        </p>
        <h1 className="font-display text-3xl sm:text-4xl uppercase tracking-tight mt-1">
          MANAGE EVENTS
        </h1>
      </div>

      {error && (
        <div
          role="alert"
          className="border-2 border-[#181615] bg-[#B85332]/15 p-4 text-sm font-medium"
        >
          {error}
        </div>
      )}

      {notice && (
        <div className="border-2 border-[#181615] bg-[#8EA48B]/35 p-4 text-sm font-medium">
          {notice}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-5">
          <EventForm
            key={editingEvent ? `edit-${editingEvent.id}` : `new-${formKey}`}
            initialEvent={editingEvent}
            onSubmit={handleFormSubmit}
            onCancelEdit={() => setEditingEvent(null)}
            submitting={submitting}
          />
        </div>

        <div className="lg:col-span-7 space-y-4">
          <h2 className="font-display text-xl uppercase">
            Upcoming Events ({events.length})
          </h2>

          {loading ? (
            <div className="border-2 border-[#181615] bg-white p-10 text-center font-mono-label text-xs uppercase">
              Loading events...
            </div>
          ) : events.length === 0 ? (
            <div className="border-2 border-[#181615] bg-white p-10 text-center text-sm text-[#5C574F]">
              No upcoming events yet. Create your first event using the form.
            </div>
          ) : (
            <div className="space-y-4">
              {events.map((event) => (
                <article
                  key={event.id}
                  className="border-2 border-[#181615] bg-white brutal-shadow p-5 space-y-4"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2 font-mono-label text-[11px] uppercase mb-1">
                        <span className="border border-[#181615] bg-[#F4F0E6] px-2 py-0.5">
                          {event.event_code}
                        </span>
                        <span className="border border-[#181615] bg-[#D1B263]/50 px-2 py-0.5">
                          {event.category}
                        </span>
                      </div>
                      <h3 className="font-display text-xl uppercase">
                        {event.name}
                      </h3>
                      <p className="text-sm text-[#5C574F]">{event.venue}</p>
                      <p className="font-mono-label text-xs text-[#5C574F] mt-0.5">
                        {formatEventDate(event.event_date)}
                      </p>
                    </div>

                    <div className="text-right font-mono-label text-xs">
                      <p className="font-display text-lg">
                        ₹{Number(event.price).toLocaleString('en-IN')}
                      </p>
                      <p className="text-[#5C574F]">
                        {event.available_seats} / {event.total_seats} seats
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-end justify-between gap-4 border-t-2 border-dashed border-[#181615]/25 pt-3">
                    <AddSeatsForm
                      eventId={event.id}
                      eventName={event.name}
                      onAddSeats={handleAddSeats}
                    />

                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => setEditingEvent(event)}
                        className="brutal-btn bg-white px-4 py-1.5 font-mono-label text-xs uppercase cursor-pointer"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeletingEvent(event)}
                        className="brutal-btn bg-[#181615] text-[#F4F0E6] px-4 py-1.5 font-mono-label text-xs uppercase cursor-pointer"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </div>

      <ConfirmDialog
        open={Boolean(deletingEvent)}
        titleId="delete-event-dialog-title"
        eyebrow="CONFIRM DELETE"
        title="DELETE EVENT?"
        message={`Delete "${deletingEvent?.name || ''}" (${deletingEvent?.event_code || ''})? This will also remove any bookings for this event.`}
        cancelLabel="Cancel"
        confirmLabel="Confirm Delete"
        confirmClassName="bg-[#181615] text-[#F4F0E6]"
        onCancel={() => setDeletingEvent(null)}
        onConfirm={handleConfirmDelete}
      />
    </section>
  );
}
