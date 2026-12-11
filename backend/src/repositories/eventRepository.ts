import { Db } from '../db';
import { EventRecord, SearchFilters } from '../types';

type NewEvent = Omit<EventRecord, 'id'>;

/** Data access for events. */
export class EventRepository {
  constructor(private readonly db: Db) {}

  create(e: NewEvent): EventRecord {
    const info = this.db
      .prepare(
        `INSERT INTO events (code, name, venue, category, dateTime, price, seatsAvailable)
         VALUES (@code, @name, @venue, @category, @dateTime, @price, @seatsAvailable)`,
      )
      .run(e);
    return this.findById(Number(info.lastInsertRowid))!;
  }

  findById(id: number): EventRecord | undefined {
    return this.db.prepare('SELECT * FROM events WHERE id = ?').get(id) as EventRecord | undefined;
  }

  findByCode(code: string): EventRecord | undefined {
    return this.db.prepare('SELECT * FROM events WHERE code = ?').get(code) as EventRecord | undefined;
  }

  update(id: number, e: NewEvent): EventRecord | undefined {
    this.db
      .prepare(
        `UPDATE events SET code=@code, name=@name, venue=@venue, category=@category,
         dateTime=@dateTime, price=@price, seatsAvailable=@seatsAvailable WHERE id=@id`,
      )
      .run({ ...e, id });
    return this.findById(id);
  }

  delete(id: number): boolean {
    return this.db.prepare('DELETE FROM events WHERE id = ?').run(id).changes > 0;
  }

  /** Upcoming events (dateTime strictly after `nowIso`) matching the optional filters. */
  search(nowIso: string, f: SearchFilters = {}, includePast = false): EventRecord[] {
    const where: string[] = [];
    const params: Record<string, unknown> = {};
    if (!includePast) {
      where.push('dateTime > @now');
      params.now = nowIso;
    }
    if (f.name) { where.push('LOWER(name) LIKE @name'); params.name = `%${f.name.toLowerCase()}%`; }
    if (f.venue) { where.push('LOWER(venue) LIKE @venue'); params.venue = `%${f.venue.toLowerCase()}%`; }
    if (f.category) { where.push('LOWER(category) = @category'); params.category = f.category.toLowerCase(); }
    if (f.from) { where.push('dateTime >= @from'); params.from = f.from; }
    if (f.to) { where.push('dateTime <= @to'); params.to = f.to; }
    if (f.minPrice !== undefined) { where.push('price >= @minPrice'); params.minPrice = f.minPrice; }
    if (f.maxPrice !== undefined) { where.push('price <= @maxPrice'); params.maxPrice = f.maxPrice; }
    const sql = `SELECT * FROM events ${where.length ? 'WHERE ' + where.join(' AND ') : ''} ORDER BY dateTime ASC`;
    return this.db.prepare(sql).all(params) as EventRecord[];
  }

  /**
   * Atomically takes seats. Returns false (and changes nothing) if not enough remain.
   * The WHERE guard makes this safe even under concurrent requests.
   */
  takeSeats(id: number, count: number): boolean {
    return (
      this.db
        .prepare('UPDATE events SET seatsAvailable = seatsAvailable - ? WHERE id = ? AND seatsAvailable >= ?')
        .run(count, id, count).changes > 0
    );
  }

  /** Adds seats (used by admins and by booking cancellation). */
  giveSeats(id: number, count: number): void {
    this.db.prepare('UPDATE events SET seatsAvailable = seatsAvailable + ? WHERE id = ?').run(count, id);
  }
}
