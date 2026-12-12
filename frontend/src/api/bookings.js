import { apiRequest } from './client.js';

export function bookEvent(eventId, tickets) {
  return apiRequest(`/events/${eventId}/book`, {
    method: 'POST',
    body: { tickets },
  });
}

export function getMyBookings() {
  return apiRequest('/bookings/me');
}

export function cancelBooking(bookingId) {
  return apiRequest(`/bookings/${bookingId}/cancel`, {
    method: 'POST',
  });
}
