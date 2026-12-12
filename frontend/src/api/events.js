import { apiRequest } from './client.js';

export function getUpcomingEvents() {
  return apiRequest('/events');
}

export function searchEvents(filters = {}) {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(filters)) {
    if (value !== undefined && value !== null && String(value).trim() !== '') {
      params.set(key, String(value).trim());
    }
  }
  const query = params.toString();
  return apiRequest(query ? `/events/search?${query}` : '/events');
}

export function createEvent(payload) {
  return apiRequest('/events', {
    method: 'POST',
    body: payload,
  });
}

export function updateEvent(id, payload) {
  return apiRequest(`/events/${id}`, {
    method: 'PUT',
    body: payload,
  });
}

export function deleteEvent(id) {
  return apiRequest(`/events/${id}`, {
    method: 'DELETE',
  });
}

export function addEventSeats(id, seats) {
  return apiRequest(`/events/${id}/add-seats`, {
    method: 'POST',
    body: { seats },
  });
}
