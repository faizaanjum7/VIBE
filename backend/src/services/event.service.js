import { AppError } from '../utils/AppError.js';
import * as eventModel from '../models/event.model.js';

/**
 * Create a new event with unique event_code and available_seats = total_seats.
 * @param {object} input
 */
export async function createEvent(input) {
  const existing = await eventModel.findByEventCode(input.event_code);
  if (existing) {
    throw new AppError('An event with this event_code already exists', 409);
  }

  const event = await eventModel.create({
    ...input,
    available_seats: input.total_seats,
  });

  return { event };
}

/**
 * Return all upcoming events.
 */
export async function listUpcomingEvents() {
  const events = await eventModel.findUpcoming();
  return { events };
}

/**
 * Search upcoming events matching optional filter criteria.
 * @param {object} filters
 */
export async function searchUpcomingEvents(filters) {
  const events = await eventModel.searchUpcoming(filters);
  return { events };
}

/**
 * Update an existing event while enforcing unique event_code and seat invariants.
 * @param {number} id
 * @param {object} updates
 */
export async function updateEvent(id, updates) {
  const existing = await eventModel.findById(id);
  if (!existing) {
    throw new AppError('Event not found', 404);
  }

  if (updates.event_code && updates.event_code !== existing.event_code) {
    const duplicate = await eventModel.findByEventCode(updates.event_code);
    if (duplicate) {
      throw new AppError('An event with this event_code already exists', 409);
    }
  }

  const payload = { ...updates };
  if (payload.total_seats !== undefined) {
    const bookedSeats = existing.total_seats - existing.available_seats;
    if (payload.total_seats < bookedSeats) {
      throw new AppError(
        `total_seats cannot be less than already booked seats (${bookedSeats})`,
        400
      );
    }
    payload.available_seats = payload.total_seats - bookedSeats;
  }

  const event = await eventModel.updateById(id, payload);
  return { event };
}

/**
 * Delete an event by id.
 * @param {number} id
 */
export async function deleteEvent(id) {
  const deletedId = await eventModel.deleteById(id);
  if (!deletedId) {
    throw new AppError('Event not found', 404);
  }
  return { message: 'Event deleted' };
}

/**
 * Increment both total_seats and available_seats for an event.
 * @param {number} id
 * @param {number} seats
 */
export async function addSeats(id, seats) {
  const event = await eventModel.addSeats(id, seats);
  if (!event) {
    throw new AppError('Event not found', 404);
  }
  return { event };
}
