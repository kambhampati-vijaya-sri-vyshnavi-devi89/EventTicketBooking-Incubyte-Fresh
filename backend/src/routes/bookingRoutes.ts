
import { Router } from 'express';
import { authenticate } from '../middleware/auth';
import { AuthService } from '../services/authService';
import { BookingService } from '../services/bookingService';
import { parseId } from '../validation';

export function bookingRoutes(auth: AuthService, bookings: BookingService): Router {
  const r = Router();

  // Authentication middleware
  r.use(authenticate(auth));

  // GET: List all bookings for the logged-in user
  r.get('/me', (req, res, next) => {
    try {
      res.json(bookings.listForUser(req.user!.id));
    } catch (e) {
      next(e);
    }
  });

  // NEW GET: Fetch one booking belonging to the logged-in user
  r.get('/:id', (req, res, next) => {
    try {
      res.json(
        bookings.getForUser(
          req.user!.id,
          parseId(req.params.id)
        )
      );
    } catch (e) {
      next(e);
    }
  });

  // POST: Cancel a booking
  r.post('/:id/cancel', (req, res, next) => {
    try {
      res.json(
        bookings.cancel(
          req.user!.id,
          parseId(req.params.id)
        )
      );
    } catch (e) {
      next(e);
    }
  });

  return r;
}
