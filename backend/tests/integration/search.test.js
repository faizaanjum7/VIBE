import { describe, it, expect } from 'vitest';
import request from 'supertest';
import '../setup.js';
import { app } from '../../src/app.js';
import { createEvent } from '../helpers.js';

function futureDays(days) {
  return new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString();
}

function pastDays(days) {
  return new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString();
}

describe('GET /api/events/search', () => {
  it('filters upcoming events by name, venue, category, date range, and price range', async () => {
    await createEvent({
      event_code: 'EVT-ROCK-NYC',
      name: 'Midnight Rock Live',
      category: 'Concert',
      venue: 'Madison Square Garden',
      event_date: futureDays(5),
      price: 120,
    });
    await createEvent({
      event_code: 'EVT-JAZZ-LA',
      name: 'Sunset Jazz Night',
      category: 'Concert',
      venue: 'Hollywood Bowl',
      event_date: futureDays(12),
      price: 60,
    });
    await createEvent({
      event_code: 'EVT-TECH-NYC',
      name: 'Cloud Engineering Summit',
      category: 'Conference',
      venue: 'Madison Tech Hub',
      event_date: futureDays(20),
      price: 250,
    });
    await createEvent({
      event_code: 'EVT-PAST-ROCK',
      name: 'Past Rock Show',
      category: 'Concert',
      venue: 'Madison Square Garden',
      event_date: pastDays(3),
      price: 80,
    });

    const byName = await request(app)
      .get('/api/events/search')
      .query({ name: 'rock' });
    expect(byName.status).toBe(200);
    expect(byName.body.events.map((e) => e.event_code)).toEqual([
      'EVT-ROCK-NYC',
    ]);

    const byVenue = await request(app)
      .get('/api/events/search')
      .query({ venue: 'madison' });
    expect(byVenue.status).toBe(200);
    expect(byVenue.body.events.map((e) => e.event_code)).toEqual([
      'EVT-ROCK-NYC',
      'EVT-TECH-NYC',
    ]);

    const byCategory = await request(app)
      .get('/api/events/search')
      .query({ category: 'concert' });
    expect(byCategory.status).toBe(200);
    expect(byCategory.body.events.map((e) => e.event_code)).toEqual([
      'EVT-ROCK-NYC',
      'EVT-JAZZ-LA',
    ]);

    const byDateRange = await request(app)
      .get('/api/events/search')
      .query({
        startDate: futureDays(7),
        endDate: futureDays(15),
      });
    expect(byDateRange.status).toBe(200);
    expect(byDateRange.body.events.map((e) => e.event_code)).toEqual([
      'EVT-JAZZ-LA',
    ]);

    const byPriceRange = await request(app)
      .get('/api/events/search')
      .query({ minPrice: '100', maxPrice: '200' });
    expect(byPriceRange.status).toBe(200);
    expect(byPriceRange.body.events.map((e) => e.event_code)).toEqual([
      'EVT-ROCK-NYC',
    ]);

    const combined = await request(app).get('/api/events/search').query({
      category: 'Concert',
      venue: 'bowl',
      minPrice: '50',
      maxPrice: '100',
    });
    expect(combined.status).toBe(200);
    expect(combined.body.events.map((e) => e.event_code)).toEqual([
      'EVT-JAZZ-LA',
    ]);
  });

  it('rejects invalid price or date filter parameters with 400', async () => {
    const badPrice = await request(app)
      .get('/api/events/search')
      .query({ minPrice: 'abc' });
    expect(badPrice.status).toBe(400);

    const invertedPrice = await request(app)
      .get('/api/events/search')
      .query({ minPrice: '200', maxPrice: '50' });
    expect(invertedPrice.status).toBe(400);

    const badDate = await request(app)
      .get('/api/events/search')
      .query({ startDate: 'not-a-date' });
    expect(badDate.status).toBe(400);
  });
});
