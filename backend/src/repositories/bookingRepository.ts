import { Db } from '../db';
import { Booking, BookingStatus, BookingWithEvent } from '../types';

/** Data access for bookings. */
export class BookingRepository {
  constructor(private readonly db: Db) {}

  create(b: Omit<Booking, 'id'>): Booking {
    const info = this.db
      .prepare(
        `INSERT INTO bookings (userId, eventId, tickets, totalPrice, bookedAt, status)
         VALUES (@userId, @eventId, @tickets, @totalPrice, @bookedAt, @status)`,
      )
      .run(b);
    return this.findById(Number(info.lastInsertRowid))!;
  }

  findById(id: number): Booking | undefined {
    return this.db.prepare('SELECT * FROM bookings WHERE id = ?').get(id) as Booking | undefined;
  }

  setStatus(id: number, status: BookingStatus): void {
    this.db.prepare('UPDATE bookings SET status = ? WHERE id = ?').run(status, id);
  }

  /** A user's bookings joined with event summary, newest first. */
  findByUser(userId: number): Omit<BookingWithEvent, 'canCancel'>[] {
    const rows = this.db
      .prepare(
        `SELECT b.*, e.code AS e_code, e.name AS e_name, e.venue AS e_venue,
                e.category AS e_category, e.dateTime AS e_dateTime
         FROM bookings b JOIN events e ON e.id = b.eventId
         WHERE b.userId = ? ORDER BY b.bookedAt DESC, b.id DESC`,
      )
      .all(userId) as any[];
    return rows.map((r) => ({
      id: r.id,
      userId: r.userId,
      eventId: r.eventId,
      tickets: r.tickets,
      totalPrice: r.totalPrice,
      bookedAt: r.bookedAt,
      status: r.status,
      event: { code: r.e_code, name: r.e_name, venue: r.e_venue, category: r.e_category, dateTime: r.e_dateTime },
    }));
  }
}
