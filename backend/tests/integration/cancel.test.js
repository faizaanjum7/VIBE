import { describe, it, expect } from 'vitest';
import request from 'supertest';
import '../setup.js';
import { app } from '../../src/app.js';
import { pool } from '../../src/config/db.js';
import { createUser, createEvent, createBooking } from '../helpers.js';

function pastIso(hoursAgo = 2) {
  return new Date(Date.now() - hoursAgo * 60 * 60 * 1000).toISOString();
}

describe('POST /api/bookings/:id/cancel', () => {
  it('rejects unauthenticated requests with 401', async () => {
    const res = await request(app).post('/api/bookings/1/cancel');

    expect(res.status).toBe(401);
  });

  it('cancels an upcoming confirmed booking and restores available_seats', async () => {
    const { token } = await createUser();
    const event = await createEvent({
      total_seats: 20,
      available_seats: 20,
      price: 25,
    });

    const bookRes = await request(app)
      .post(`/api/events/${event.id}/book`)
      .set('Authorization', `Bearer ${token}`)
      .send({ tickets: 4 });
    expect(bookRes.status).toBe(201);

    const bookingId = bookRes.body.booking.id;
    const cancelRes = await request(app)
      .post(`/api/bookings/${bookingId}/cancel`)
      .set('Authorization', `Bearer ${token}`);

    expect(cancelRes.status).toBe(200);
    expect(cancelRes.body.booking).toMatchObject({
      id: bookingId,
      status: 'cancelled',
    });

    const { rows } = await pool.query(
      'SELECT available_seats FROM events WHERE id = $1',
      [event.id]
    );
    expect(rows[0].available_seats).toBe(20);
  });

  it('forbids another user from cancelling someone else booking with 403', async () => {
    const { user: owner } = await createUser({ email: 'owner@example.com' });
    const { token: otherToken } = await createUser({
      email: 'other@example.com',
    });
    const event = await createEvent({
      total_seats: 20,
      available_seats: 18,
    });
    const booking = await createBooking({
      userId: owner.id,
      eventId: event.id,
      tickets: 2,
      totalPrice: 100,
    });

    const res = await request(app)
      .post(`/api/bookings/${booking.id}/cancel`)
      .set('Authorization', `Bearer ${otherToken}`);

    expect(res.status).toBe(403);

    const { rows } = await pool.query(
      'SELECT status FROM bookings WHERE id = $1',
      [booking.id]
    );
    expect(rows[0].status).toBe('confirmed');
  });

  it('rejects cancelling an already cancelled booking with 409 without restoring seats twice', async () => {
    const { user, token } = await createUser();
    const event = await createEvent({
      total_seats: 20,
      available_seats: 17,
    });
    const booking = await createBooking({
      userId: user.id,
      eventId: event.id,
      tickets: 3,
      totalPrice: 150,
    });

    const firstCancel = await request(app)
      .post(`/api/bookings/${booking.id}/cancel`)
      .set('Authorization', `Bearer ${token}`);
    expect(firstCancel.status).toBe(200);

    const secondCancel = await request(app)
      .post(`/api/bookings/${booking.id}/cancel`)
      .set('Authorization', `Bearer ${token}`);
    expect(secondCancel.status).toBe(409);

    const { rows } = await pool.query(
      'SELECT available_seats FROM events WHERE id = $1',
      [event.id]
    );
    expect(rows[0].available_seats).toBe(20);
  });

  it('rejects cancelling a booking after the event has started with 400', async () => {
    const { user, token } = await createUser();
    const startedEvent = await createEvent({
      event_date: pastIso(1),
      total_seats: 20,
      available_seats: 16,
    });
    const booking = await createBooking({
      userId: user.id,
      eventId: startedEvent.id,
      tickets: 4,
      totalPrice: 200,
    });

    const res = await request(app)
      .post(`/api/bookings/${booking.id}/cancel`)
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/started|past/i);

    const { rows: bookingRows } = await pool.query(
      'SELECT status FROM bookings WHERE id = $1',
      [booking.id]
    );
    expect(bookingRows[0].status).toBe('confirmed');

    const { rows: eventRows } = await pool.query(
      'SELECT available_seats FROM events WHERE id = $1',
      [startedEvent.id]
    );
    expect(eventRows[0].available_seats).toBe(16);
  });

  it('returns 404 for a non-existent booking id and 400 for invalid id', async () => {
    const { token } = await createUser();

    const notFound = await request(app)
      .post('/api/bookings/999999/cancel')
      .set('Authorization', `Bearer ${token}`);
    expect(notFound.status).toBe(404);

    const badId = await request(app)
      .post('/api/bookings/not-an-id/cancel')
      .set('Authorization', `Bearer ${token}`);
    expect(badId.status).toBe(400);
  });
});
