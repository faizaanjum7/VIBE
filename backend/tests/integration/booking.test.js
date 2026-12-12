import { describe, it, expect } from 'vitest';
import request from 'supertest';
import '../setup.js';
import { app } from '../../src/app.js';
import { pool } from '../../src/config/db.js';
import { createUser, createAdmin, createEvent } from '../helpers.js';

function futureIso(daysAhead = 7) {
  return new Date(Date.now() + daysAhead * 24 * 60 * 60 * 1000).toISOString();
}

function pastIso(daysAgo = 2) {
  return new Date(Date.now() - daysAgo * 24 * 60 * 60 * 1000).toISOString();
}

describe('Bookings & Seats API', () => {
  describe('POST /api/events/:id/book', () => {
    it('rejects unauthenticated requests with 401', async () => {
      const event = await createEvent();

      const res = await request(app)
        .post(`/api/events/${event.id}/book`)
        .send({ tickets: 2 });

      expect(res.status).toBe(401);
    });

    it('books tickets, computes total_price, and decrements available_seats', async () => {
      const { user, token } = await createUser();
      const event = await createEvent({
        total_seats: 50,
        available_seats: 50,
        price: 49.5,
      });

      const res = await request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${token}`)
        .send({ tickets: 3 });

      expect(res.status).toBe(201);
      expect(res.body.booking).toMatchObject({
        user_id: Number(user.id),
        event_id: Number(event.id),
        tickets: 3,
        total_price: 148.5,
        status: 'confirmed',
      });
      expect(typeof res.body.booking.id).toBe('number');

      const { rows } = await pool.query(
        'SELECT total_seats, available_seats FROM events WHERE id = $1',
        [event.id]
      );
      expect(rows[0].total_seats).toBe(50);
      expect(rows[0].available_seats).toBe(47);
    });

    it('rejects non-whole or non-positive ticket counts with 400', async () => {
      const { token } = await createUser();
      const event = await createEvent();

      for (const badTickets of [0, -2, 1.5, 'abc', null]) {
        const res = await request(app)
          .post(`/api/events/${event.id}/book`)
          .set('Authorization', `Bearer ${token}`)
          .send({ tickets: badTickets });

        expect(res.status).toBe(400);
      }
    });

    it('rejects booking more tickets than available_seats with 409', async () => {
      const { token } = await createUser();
      const event = await createEvent({
        total_seats: 10,
        available_seats: 2,
      });

      const res = await request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${token}`)
        .send({ tickets: 3 });

      expect(res.status).toBe(409);
      expect(res.body.error).toMatch(/seat/i);

      const { rows } = await pool.query(
        'SELECT available_seats FROM events WHERE id = $1',
        [event.id]
      );
      expect(rows[0].available_seats).toBe(2);
    });

    it('rejects booking a past event with 400 and leaves seats unchanged', async () => {
      const { token } = await createUser();
      const pastEvent = await createEvent({
        event_date: pastIso(1),
        total_seats: 20,
        available_seats: 20,
      });

      const res = await request(app)
        .post(`/api/events/${pastEvent.id}/book`)
        .set('Authorization', `Bearer ${token}`)
        .send({ tickets: 1 });

      expect(res.status).toBe(400);
      expect(res.body.error).toMatch(/past|started/i);

      const { rows } = await pool.query(
        'SELECT available_seats FROM events WHERE id = $1',
        [pastEvent.id]
      );
      expect(rows[0].available_seats).toBe(20);
    });

    it('returns 404 for a non-existent event', async () => {
      const { token } = await createUser();

      const res = await request(app)
        .post('/api/events/999999/book')
        .set('Authorization', `Bearer ${token}`)
        .send({ tickets: 1 });

      expect(res.status).toBe(404);
    });

    it('prevents overbooking under concurrent requests using row locking', async () => {
      const { token: token1 } = await createUser();
      const { token: token2 } = await createUser();
      const event = await createEvent({
        total_seats: 5,
        available_seats: 5,
        price: 20,
      });

      const [res1, res2] = await Promise.all([
        request(app)
          .post(`/api/events/${event.id}/book`)
          .set('Authorization', `Bearer ${token1}`)
          .send({ tickets: 3 }),
        request(app)
          .post(`/api/events/${event.id}/book`)
          .set('Authorization', `Bearer ${token2}`)
          .send({ tickets: 3 }),
      ]);

      const statuses = [res1.status, res2.status].sort((a, b) => a - b);
      expect(statuses).toEqual([201, 409]);

      const { rows } = await pool.query(
        'SELECT available_seats FROM events WHERE id = $1',
        [event.id]
      );
      expect(rows[0].available_seats).toBe(2);
    });
  });

  describe('POST /api/events/:id/add-seats', () => {
    it('rejects non-admin users with 403', async () => {
      const { token } = await createUser();
      const event = await createEvent();

      const res = await request(app)
        .post(`/api/events/${event.id}/add-seats`)
        .set('Authorization', `Bearer ${token}`)
        .send({ seats: 10 });

      expect(res.status).toBe(403);
    });

    it('increments both total_seats and available_seats as admin', async () => {
      const { token } = await createAdmin();
      const event = await createEvent({
        total_seats: 40,
        available_seats: 15,
      });

      const res = await request(app)
        .post(`/api/events/${event.id}/add-seats`)
        .set('Authorization', `Bearer ${token}`)
        .send({ seats: 25 });

      expect(res.status).toBe(200);
      expect(res.body.event).toMatchObject({
        id: Number(event.id),
        total_seats: 65,
        available_seats: 40,
      });
    });

    it('rejects non-positive or non-integer seat additions with 400', async () => {
      const { token } = await createAdmin();
      const event = await createEvent();

      for (const badSeats of [0, -5, 1.5, 'ten']) {
        const res = await request(app)
          .post(`/api/events/${event.id}/add-seats`)
          .set('Authorization', `Bearer ${token}`)
          .send({ seats: badSeats });

        expect(res.status).toBe(400);
      }
    });

    it('returns 404 when adding seats to a non-existent event', async () => {
      const { token } = await createAdmin();

      const res = await request(app)
        .post('/api/events/999999/add-seats')
        .set('Authorization', `Bearer ${token}`)
        .send({ seats: 10 });

      expect(res.status).toBe(404);
    });
  });

  describe('GET /api/bookings/me', () => {
    it('rejects unauthenticated requests with 401', async () => {
      const res = await request(app).get('/api/bookings/me');

      expect(res.status).toBe(401);
    });

    it('returns only the authenticated user bookings with event details', async () => {
      const { token: aliceToken } = await createUser({
        email: 'alice.bookings@example.com',
      });
      const { token: bobToken } = await createUser({
        email: 'bob.bookings@example.com',
      });

      const event1 = await createEvent({
        event_code: 'EVT-B1',
        name: 'First Show',
        venue: 'Hall A',
        event_date: futureIso(3),
        price: 30,
      });
      const event2 = await createEvent({
        event_code: 'EVT-B2',
        name: 'Second Show',
        venue: 'Hall B',
        event_date: futureIso(5),
        price: 40,
      });

      await request(app)
        .post(`/api/events/${event1.id}/book`)
        .set('Authorization', `Bearer ${aliceToken}`)
        .send({ tickets: 2 });

      await request(app)
        .post(`/api/events/${event2.id}/book`)
        .set('Authorization', `Bearer ${bobToken}`)
        .send({ tickets: 1 });

      const res = await request(app)
        .get('/api/bookings/me')
        .set('Authorization', `Bearer ${aliceToken}`);

      expect(res.status).toBe(200);
      expect(res.body.bookings).toHaveLength(1);
      expect(res.body.bookings[0]).toMatchObject({
        event_id: Number(event1.id),
        tickets: 2,
        total_price: 60,
        status: 'confirmed',
        event_name: 'First Show',
        event_code: 'EVT-B1',
        venue: 'Hall A',
      });
    });
  });
});
