import { describe, it, expect } from 'vitest';
import request from 'supertest';
import '../setup.js';
import { app } from '../../src/app.js';
import { pool } from '../../src/config/db.js';
import { createUser, createAdmin, createEvent } from '../helpers.js';

function futureIso(daysAhead = 10) {
  return new Date(Date.now() + daysAhead * 24 * 60 * 60 * 1000).toISOString();
}

function pastIso(daysAgo = 5) {
  return new Date(Date.now() - daysAgo * 24 * 60 * 60 * 1000).toISOString();
}

describe('Events API', () => {
  describe('POST /api/events', () => {
    const validPayload = () => ({
      event_code: 'EVT-CONF-2027',
      name: 'Tech Summit 2027',
      category: 'Conference',
      description: 'Annual engineering conference',
      venue: 'Convention Center',
      event_date: futureIso(14),
      total_seats: 200,
      price: 99.5,
    });

    it('rejects unauthenticated requests with 401', async () => {
      const res = await request(app).post('/api/events').send(validPayload());

      expect(res.status).toBe(401);
    });

    it('rejects non-admin users with 403', async () => {
      const { token } = await createUser();

      const res = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${token}`)
        .send(validPayload());

      expect(res.status).toBe(403);
    });

    it('creates an event as admin with available_seats equal to total_seats', async () => {
      const { token } = await createAdmin();
      const payload = validPayload();

      const res = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${token}`)
        .send(payload);

      expect(res.status).toBe(201);
      expect(res.body.event).toMatchObject({
        event_code: payload.event_code,
        name: payload.name,
        category: payload.category,
        description: payload.description,
        venue: payload.venue,
        total_seats: 200,
        available_seats: 200,
        price: 99.5,
      });
      expect(typeof res.body.event.id).toBe('number');
    });

    it('rejects duplicate event_code with 409', async () => {
      const { token } = await createAdmin();
      await createEvent({ event_code: 'EVT-DUP-1' });

      const res = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${token}`)
        .send({ ...validPayload(), event_code: 'EVT-DUP-1' });

      expect(res.status).toBe(409);
      expect(res.body.error).toMatch(/event_code|already/i);
    });

    it('rejects invalid event data with 400', async () => {
      const { token } = await createAdmin();

      const res = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${token}`)
        .send({
          event_code: '',
          name: '',
          category: 'Music',
          venue: 'Hall',
          event_date: 'not-a-date',
          total_seats: 0,
          price: -10,
        });

      expect(res.status).toBe(400);
      expect(res.body.error).toBe('Validation failed');
    });
  });

  describe('GET /api/events', () => {
    it('returns only upcoming events ordered by event_date ascending', async () => {
      await createEvent({
        event_code: 'EVT-PAST',
        name: 'Past Event',
        event_date: pastIso(2),
      });
      await createEvent({
        event_code: 'EVT-LATER',
        name: 'Later Event',
        event_date: futureIso(10),
      });
      await createEvent({
        event_code: 'EVT-SOON',
        name: 'Soon Event',
        event_date: futureIso(2),
      });

      const res = await request(app).get('/api/events');

      expect(res.status).toBe(200);
      expect(res.body.events).toHaveLength(2);
      expect(res.body.events.map((e) => e.event_code)).toEqual([
        'EVT-SOON',
        'EVT-LATER',
      ]);
    });

    it('returns an empty list when there are no upcoming events', async () => {
      await createEvent({ event_code: 'EVT-OLD', event_date: pastIso(1) });

      const res = await request(app).get('/api/events');

      expect(res.status).toBe(200);
      expect(res.body.events).toEqual([]);
    });
  });

  describe('PUT /api/events/:id', () => {
    it('rejects non-admin users with 403', async () => {
      const { token } = await createUser();
      const event = await createEvent({ event_code: 'EVT-UPD-1' });

      const res = await request(app)
        .put(`/api/events/${event.id}`)
        .set('Authorization', `Bearer ${token}`)
        .send({ name: 'Hacked Name' });

      expect(res.status).toBe(403);
    });

    it('updates event details as admin and allows keeping the same event_code', async () => {
      const { token } = await createAdmin();
      const event = await createEvent({
        event_code: 'EVT-SAME',
        name: 'Original Name',
        total_seats: 100,
        available_seats: 80,
        price: 40,
      });

      const res = await request(app)
        .put(`/api/events/${event.id}`)
        .set('Authorization', `Bearer ${token}`)
        .send({
          event_code: 'EVT-SAME',
          name: 'Updated Name',
          total_seats: 120,
          price: 55.25,
        });

      expect(res.status).toBe(200);
      expect(res.body.event).toMatchObject({
        id: Number(event.id),
        event_code: 'EVT-SAME',
        name: 'Updated Name',
        total_seats: 120,
        available_seats: 100,
        price: 55.25,
      });
    });

    it('rejects reducing total_seats below already booked seats with 400', async () => {
      const { token } = await createAdmin();
      const event = await createEvent({
        event_code: 'EVT-SEATS',
        total_seats: 50,
        available_seats: 10, // 40 already booked
      });

      const res = await request(app)
        .put(`/api/events/${event.id}`)
        .set('Authorization', `Bearer ${token}`)
        .send({ total_seats: 30 });

      expect(res.status).toBe(400);
    });

    it('rejects changing event_code to another existing event_code with 409', async () => {
      const { token } = await createAdmin();
      await createEvent({ event_code: 'EVT-EXISTING' });
      const target = await createEvent({ event_code: 'EVT-TARGET' });

      const res = await request(app)
        .put(`/api/events/${target.id}`)
        .set('Authorization', `Bearer ${token}`)
        .send({ event_code: 'EVT-EXISTING' });

      expect(res.status).toBe(409);
    });

    it('returns 404 for a non-existent event id', async () => {
      const { token } = await createAdmin();

      const res = await request(app)
        .put('/api/events/999999')
        .set('Authorization', `Bearer ${token}`)
        .send({ name: 'Ghost Event' });

      expect(res.status).toBe(404);
    });
  });

  describe('DELETE /api/events/:id', () => {
    it('rejects non-admin users with 403', async () => {
      const { token } = await createUser();
      const event = await createEvent();

      const res = await request(app)
        .delete(`/api/events/${event.id}`)
        .set('Authorization', `Bearer ${token}`);

      expect(res.status).toBe(403);
    });

    it('deletes an event as admin', async () => {
      const { token } = await createAdmin();
      const event = await createEvent({ event_code: 'EVT-DEL' });

      const res = await request(app)
        .delete(`/api/events/${event.id}`)
        .set('Authorization', `Bearer ${token}`);

      expect(res.status).toBe(200);

      const { rows } = await pool.query('SELECT id FROM events WHERE id = $1', [
        event.id,
      ]);
      expect(rows).toHaveLength(0);
    });

    it('returns 404 when deleting a non-existent event', async () => {
      const { token } = await createAdmin();

      const res = await request(app)
        .delete('/api/events/999999')
        .set('Authorization', `Bearer ${token}`);

      expect(res.status).toBe(404);
    });
  });
});
