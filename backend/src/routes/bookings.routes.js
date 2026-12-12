import { Router } from 'express';
import { authenticate } from '../middleware/authenticate.js';
import {
  getMyBookings,
  cancelBooking,
} from '../controllers/booking.controller.js';

const router = Router();

router.get('/me', authenticate, getMyBookings);
router.post('/:id/cancel', authenticate, cancelBooking);

export default router;
