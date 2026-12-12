import { pool } from '../config/db.js';
import { AppError } from '../utils/AppError.js';
import * as eventModel from '../models/event.model.js';
import * as bookingModel from '../models/booking.model.js';

/**
 * Execute work inside a PostgreSQL transaction, rolling back on any failure.
 * @template T
 * @param {(client: import('pg').PoolClient) => Promise<T>} work
 * @returns {Promise<T>}
 */
async function withTransaction(work) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const result = await work(client);
    await client.query('COMMIT');
    return result;
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

/**
 * Book tickets for an upcoming event with row-level locking to prevent overbooking.
 * @param {{ userId: number, eventId: number, tickets: number }} params
 */
export async function bookTickets({ userId, eventId, tickets }) {
  return withTransaction(async (client) => {
    const event = await eventModel.findByIdForUpdate(eventId, client);
    if (!event) {
      throw new AppError('Event not found', 404);
    }

    if (new Date(event.event_date).getTime() <= Date.now()) {
      throw new AppError('Cannot book tickets for a past event', 400);
    }

    if (tickets > event.available_seats) {
      throw new AppError(
        `Only ${event.available_seats} seat(s) available`,
        409
      );
    }

    const totalPrice = Number((event.price * tickets).toFixed(2));
    const updatedEvent = await eventModel.adjustAvailableSeats(
      eventId,
      -tickets,
      client
    );
    const booking = await bookingModel.create(
      { userId, eventId, tickets, totalPrice },
      client
    );

    return { booking, event: updatedEvent };
  });
}

/**
 * List bookings belonging to the authenticated user.
 * @param {number} userId
 */
export async function getUserBookings(userId) {
  const bookings = await bookingModel.findByUserId(userId);
  return { bookings };
}

/**
 * Cancel an upcoming confirmed booking owned by the user and restore seats atomically.
 * @param {{ bookingId: number, userId: number }} params
 */
export async function cancelBooking({ bookingId, userId }) {
  return withTransaction(async (client) => {
    const record = await bookingModel.findByIdWithEventForUpdate(
      bookingId,
      client
    );
    if (!record) {
      throw new AppError('Booking not found', 404);
    }

    if (record.user_id !== Number(userId)) {
      throw new AppError('You can only cancel your own bookings', 403);
    }

    if (record.status === 'cancelled') {
      throw new AppError('Booking is already cancelled', 409);
    }

    if (new Date(record.event_date).getTime() <= Date.now()) {
      throw new AppError(
        'Cannot cancel booking after the event has started',
        400
      );
    }

    const booking = await bookingModel.markCancelled(bookingId, client);
    const event = await eventModel.adjustAvailableSeats(
      record.event_id,
      record.tickets,
      client
    );

    return { booking, event };
  });
}
