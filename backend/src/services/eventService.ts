import { badRequest, conflict, notFound } from '../errors';
import { EventRepository } from '../repositories/eventRepository';
import { Clock, EventRecord, SearchFilters } from '../types';
import { isWholeNumber, parseEventInput } from '../validation';

/** Business logic for managing and discovering events. */
export class EventService {
  constructor(private readonly events: EventRepository, private readonly now: Clock) {}

  create(body: unknown): EventRecord {
    const input = parseEventInput(body);
    if (this.events.findByCode(input.code)) throw conflict(`Event code "${input.code}" already exists`);
    return this.events.create(input);
  }

  get(id: number): EventRecord {
    const e = this.events.findById(id);
    if (!e) throw notFound('Event not found');
    return e;
  }

  listUpcoming(): EventRecord[] {
    return this.events.search(this.now().toISOString());
  }

  search(query: Record<string, unknown>): EventRecord[] {
    const filters = this.parseFilters(query);
    return this.events.search(this.now().toISOString(), filters, query.includePast === 'true');
  }

  update(id: number, body: unknown): EventRecord {
    this.get(id);
    const input = parseEventInput(body);
    const clash = this.events.findByCode(input.code);
    if (clash && clash.id !== id) throw conflict(`Event code "${input.code}" already exists`);
    return this.events.update(id, input)!;
  }

  delete(id: number): void {
    if (!this.events.delete(id)) throw notFound('Event not found');
  }

  addSeats(id: number, seats: unknown): EventRecord {
    this.get(id);
    if (!isWholeNumber(seats, 1)) throw badRequest('seats must be a whole number of at least 1');
    this.events.giveSeats(id, seats);
    return this.get(id);
  }

  private parseFilters(q: Record<string, unknown>): SearchFilters {
    const str = (k: string) => (typeof q[k] === 'string' && (q[k] as string).trim() ? (q[k] as string).trim() : undefined);
    const num = (k: string) => {
      const s = str(k);
      if (s === undefined) return undefined;
      const n = Number(s);
      if (!Number.isFinite(n) || n < 0) throw badRequest(`${k} must be a non-negative number`);
      return n;
    };
    const date = (k: string, endOfDay: boolean) => {
      const s = str(k);
      if (s === undefined) return undefined;
      const d = new Date(/^\d{4}-\d{2}-\d{2}$/.test(s) ? `${s}T${endOfDay ? '23:59:59.999' : '00:00:00.000'}Z` : s);
      if (Number.isNaN(d.getTime())) throw badRequest(`${k} must be a valid date`);
      return d.toISOString();
    };
    const f: SearchFilters = {
      name: str('name'), venue: str('venue'), category: str('category'),
      from: date('from', false), to: date('to', true),
      minPrice: num('minPrice'), maxPrice: num('maxPrice'),
    };
    if (f.minPrice !== undefined && f.maxPrice !== undefined && f.minPrice > f.maxPrice) {
      throw badRequest('minPrice cannot be greater than maxPrice');
    }
    if (f.from && f.to && f.from > f.to) throw badRequest('from cannot be after to');
    return f;
  }
}
