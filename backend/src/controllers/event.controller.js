import {
  createEventSchema,
  updateEventSchema,
  searchEventsQuerySchema,
  positiveIdSchema,
  validateWithSchema,
} from '../utils/validators.js';
import * as eventService from '../services/event.service.js';

/**
 * Handle POST /api/events.
 */
export async function createEvent(req, res) {
  const input = validateWithSchema(createEventSchema, req.body);
  const result = await eventService.createEvent(input);
  res.status(201).json(result);
}

/**
 * Handle GET /api/events.
 */
export async function listEvents(req, res) {
  const result = await eventService.listUpcomingEvents();
  res.status(200).json(result);
}

/**
 * Handle GET /api/events/search.
 */
export async function searchEvents(req, res) {
  const filters = validateWithSchema(searchEventsQuerySchema, req.query);
  const result = await eventService.searchUpcomingEvents(filters);
  res.status(200).json(result);
}

/**
 * Handle PUT /api/events/:id.
 */
export async function updateEvent(req, res) {
  const id = validateWithSchema(positiveIdSchema, req.params.id);
  const updates = validateWithSchema(updateEventSchema, req.body);
  const result = await eventService.updateEvent(id, updates);
  res.status(200).json(result);
}

/**
 * Handle DELETE /api/events/:id.
 */
export async function deleteEvent(req, res) {
  const id = validateWithSchema(positiveIdSchema, req.params.id);
  const result = await eventService.deleteEvent(id);
  res.status(200).json(result);
}
