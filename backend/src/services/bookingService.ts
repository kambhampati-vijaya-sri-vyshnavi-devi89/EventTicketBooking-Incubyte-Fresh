
import { Db } from '../db';
import { badRequest, conflict, forbidden, notFound } from '../errors';
import { BookingRepository } from '../repositories/bookingRepository';
import { EventRepository } from '../repositories/eventRepository';
import { Booking, BookingWithEvent, Clock } from '../types';
import { isWholeNumber } from '../validation';

/** Booking and cancellation rules. Every state change runs inside one DB transaction. */
export class BookingService {
  constructor(
    private readonly db: Db,
    private readonly events: EventRepository,
    private readonly bookings: BookingRepository,
    private readonly now: Clock,
  ) {}

  book(userId: number, eventId: number, tickets: unknown): Booking {
    if (!isWholeNumber(tickets, 1)) {
      throw badRequest('tickets must be a whole number of at least 1');
    }

    // Throwing inside the transaction rolls everything back,
    // so seats never change on failure.
    return this.db.transaction(() => {
      const event = this.events.findById(eventId);

      if (!event) throw notFound('Event not found');

      if (new Date(event.dateTime) <= this.now()) {
        throw conflict('This event has already started');
      }

      if (tickets > event.seatsAvailable) {
        throw conflict(`Only ${event.seatsAvailable} seat(s) available`);
      }

      if (!this.events.takeSeats(eventId, tickets)) {
        throw conflict('Not enough seats available');
      }

      return this.bookings.create({
        userId,
        eventId,
        tickets,
        totalPrice: Math.round(event.price * tickets * 100) / 100,
        bookedAt: this.now().toISOString(),
        status: 'CONFIRMED',
      });
    })();
  }

  listForUser(userId: number): BookingWithEvent[] {
    const now = this.now();

    return this.bookings.findByUser(userId).map((b) => ({
      ...b,
      canCancel: b.status === 'CONFIRMED' && new Date(b.event.dateTime) > now,
    }));
  }

  /** Fetch one booking and verify ownership. */
  getForUser(userId: number, bookingId: number): BookingWithEvent {
    this.ownedBooking(userId, bookingId);
    return this.listForUser(userId).find((b) => b.id === bookingId)!;
  }

  cancel(userId: number, bookingId: number): Booking {
    return this.db.transaction(() => {
      const booking = this.ownedBooking(userId, bookingId);

      if (booking.status === 'CANCELLED') {
        throw conflict('Booking is already cancelled');
      }

      const event = this.events.findById(booking.eventId)!;

      if (new Date(event.dateTime) <= this.now()) {
        throw conflict('Cannot cancel after the event has started');
      }

      this.bookings.setStatus(bookingId, 'CANCELLED');
      this.events.giveSeats(booking.eventId, booking.tickets);

      return this.bookings.findById(bookingId)!;
    })();
  }

  /** Loads a booking and ensures it belongs to the user (404 if missing, 403 if not theirs). */
  private ownedBooking(userId: number, bookingId: number): Booking {
    const booking = this.bookings.findById(bookingId);
    if (!booking) throw notFound('Booking not found');
    if (booking.userId !== userId) throw forbidden('You can only access your own bookings');
    return booking;
  }
}
