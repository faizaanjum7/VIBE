import {
  bookEventSchema,
  positiveIdSchema,
  validateWithSchema,
} from '../utils/validators.js';
import * as bookingService from '../services/booking.service.js';

/**
 * Handle POST /api/events/:id/book.
 */
export async function bookEvent(req, res) {
  const eventId = validateWithSchema(positiveIdSchema, req.params.id);
  const { tickets } = validateWithSchema(bookEventSchema, req.body);
  const result = await bookingService.bookTickets({
    userId: req.user.id,
    eventId,
    tickets,
  });
  res.status(201).json(result);
}

/**
 * Handle GET /api/bookings/me.
 */
export async function getMyBookings(req, res) {
  const result = await bookingService.getUserBookings(req.user.id);
  res.status(200).json(result);
}

/**
 * Handle POST /api/bookings/:id/cancel.
 */
export async function cancelBooking(req, res) {
  const bookingId = validateWithSchema(positiveIdSchema, req.params.id);
  const result = await bookingService.cancelBooking({
    bookingId,
    userId: req.user.id,
  });
  res.status(200).json(result);
}
