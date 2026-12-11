import { badRequest } from './errors';
import { EventRecord } from './types';

const isNonEmptyString = (v: unknown): v is string => typeof v === 'string' && v.trim().length > 0;

/** Parses a route id param into a positive integer or throws 400. */
export function parseId(raw: unknown): number {
  const n = Number(raw);
  if (!Number.isInteger(n) || n < 1) throw badRequest('Invalid id');
  return n;
}

/** True only for real JSON numbers that are whole and >= min (rejects "2", 1.5, NaN, null). */
export function isWholeNumber(v: unknown, min: number): v is number {
  return typeof v === 'number' && Number.isInteger(v) && v >= min;
}

/** Validates an event payload (create or full update) and returns a clean record. */
export function parseEventInput(body: any): Omit<EventRecord, 'id'> {
  const b = body ?? {};
  for (const f of ['code', 'name', 'venue', 'category'] as const) {
    if (!isNonEmptyString(b[f])) throw badRequest(`${f} is required`);
  }
  if (!isNonEmptyString(b.dateTime) || Number.isNaN(Date.parse(b.dateTime))) {
    throw badRequest('dateTime must be a valid ISO date-time');
  }
  if (typeof b.price !== 'number' || !Number.isFinite(b.price) || b.price < 0) {
    throw badRequest('price must be a number of 0 or more');
  }
  if (!isWholeNumber(b.seatsAvailable, 0)) {
    throw badRequest('seatsAvailable must be a whole number of 0 or more');
  }
  return {
    code: b.code.trim(),
    name: b.name.trim(),
    venue: b.venue.trim(),
    category: b.category.trim().toLowerCase(),
    dateTime: new Date(b.dateTime).toISOString(),
    price: b.price,
    seatsAvailable: b.seatsAvailable,
  };
}
