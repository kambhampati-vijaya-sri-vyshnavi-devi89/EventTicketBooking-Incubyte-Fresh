import { Router } from 'express';
import { authenticate } from '../middleware/auth';
import { AuthService } from '../services/authService';
import { BookingService } from '../services/bookingService';
import { parseId } from '../validation';

export function bookingRoutes(auth: AuthService, bookings: BookingService): Router {
  const r = Router();
  r.use(authenticate(auth));
  r.get('/me', (req, res, next) => { try { res.json(bookings.listForUser(req.user!.id)); } catch (e) { next(e); } });
  r.post('/:id/cancel', (req, res, next) => {
    try { res.json(bookings.cancel(req.user!.id, parseId(req.params.id))); } catch (e) { next(e); }
  });
  return r;
}
