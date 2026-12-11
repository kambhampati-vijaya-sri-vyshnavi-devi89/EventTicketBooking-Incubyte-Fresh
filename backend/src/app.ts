import cors from 'cors';
import express from 'express';
import { Db } from './db';
import { errorHandler } from './middleware/errorHandler';
import { BookingRepository } from './repositories/bookingRepository';
import { EventRepository } from './repositories/eventRepository';
import { UserRepository } from './repositories/userRepository';
import { authRoutes } from './routes/authRoutes';
import { bookingRoutes } from './routes/bookingRoutes';
import { eventRoutes } from './routes/eventRoutes';
import { AuthService } from './services/authService';
import { BookingService } from './services/bookingService';
import { EventService } from './services/eventService';
import { Clock } from './types';

export interface AppOptions {
  db: Db;
  jwtSecret: string;
  corsOrigin?: string;
  now?: Clock;
}

/** Composition root: wires repositories -> services -> routes. */
export function createApp({ db, jwtSecret, corsOrigin, now = () => new Date() }: AppOptions) {
  const users = new UserRepository(db);
  const eventRepo = new EventRepository(db);
  const bookingRepo = new BookingRepository(db);

  const auth = new AuthService(users, jwtSecret);
  const events = new EventService(eventRepo, now);
  const bookings = new BookingService(db, eventRepo, bookingRepo, now);

  const app = express();
  app.use(cors({ origin: corsOrigin ?? true }));
  app.use(express.json());
  app.get('/api/health', (_req, res) => res.json({ status: 'ok' }));
  app.use('/api/auth', authRoutes(auth));
  app.use('/api/events', eventRoutes(auth, events, bookings));
  app.use('/api/bookings', bookingRoutes(auth, bookings));
  app.use((_req, res) => res.status(404).json({ error: 'Route not found' }));
  app.use(errorHandler);
  return { app, users };
}
