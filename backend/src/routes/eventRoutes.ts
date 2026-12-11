import { Router } from 'express';
import { authenticate, requireAdmin } from '../middleware/auth';
import { AuthService } from '../services/authService';
import { BookingService } from '../services/bookingService';
import { EventService } from '../services/eventService';
import { parseId } from '../validation';

export function eventRoutes(auth: AuthService, events: EventService, bookings: BookingService): Router {
  const r = Router();
  r.use(authenticate(auth)); // every event endpoint is protected

  r.get('/', (_req, res) => res.json(events.listUpcoming()));
  // NOTE: must be registered before '/:id' or "search" would be parsed as an id.
  r.get('/search', (req, res, next) => { try { res.json(events.search(req.query)); } catch (e) { next(e); } });
  r.get('/:id', (req, res, next) => { try { res.json(events.get(parseId(req.params.id))); } catch (e) { next(e); } });

  r.post('/', requireAdmin, (req, res, next) => {
    try { res.status(201).json(events.create(req.body)); } catch (e) { next(e); }
  });
  r.put('/:id', requireAdmin, (req, res, next) => {
    try { res.json(events.update(parseId(req.params.id), req.body)); } catch (e) { next(e); }
  });
  r.delete('/:id', requireAdmin, (req, res, next) => {
    try { events.delete(parseId(req.params.id)); res.status(204).end(); } catch (e) { next(e); }
  });
  r.post('/:id/add-seats', requireAdmin, (req, res, next) => {
    try { res.json(events.addSeats(parseId(req.params.id), req.body?.seats)); } catch (e) { next(e); }
  });
  r.post('/:id/book', (req, res, next) => {
    try {
      res.status(201).json(bookings.book(req.user!.id, parseId(req.params.id), req.body?.tickets));
    } catch (e) { next(e); }
  });
  return r;
}
