import { Router } from 'express';
import { authenticate } from '../middleware/authenticate.js';
import { requireAdmin } from '../middleware/requireAdmin.js';
import {
  createEvent,
  listEvents,
  searchEvents,
  updateEvent,
  deleteEvent,
  addSeats,
} from '../controllers/event.controller.js';
import { bookEvent } from '../controllers/booking.controller.js';

const router = Router();

router.get('/', listEvents);
router.get('/search', searchEvents);

router.post('/', authenticate, requireAdmin, createEvent);
router.post('/:id/book', authenticate, bookEvent);
router.post('/:id/add-seats', authenticate, requireAdmin, addSeats);
router.put('/:id', authenticate, requireAdmin, updateEvent);
router.delete('/:id', authenticate, requireAdmin, deleteEvent);

export default router;
