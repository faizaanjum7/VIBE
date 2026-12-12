import { Router } from 'express';
import { authenticate } from '../middleware/authenticate.js';
import { requireAdmin } from '../middleware/requireAdmin.js';
import {
  createEvent,
  listEvents,
  searchEvents,
  updateEvent,
  deleteEvent,
} from '../controllers/event.controller.js';

const router = Router();

router.get('/', listEvents);
router.get('/search', searchEvents);

router.post('/', authenticate, requireAdmin, createEvent);
router.put('/:id', authenticate, requireAdmin, updateEvent);
router.delete('/:id', authenticate, requireAdmin, deleteEvent);

export default router;
