import { describe, expect, it } from 'vitest';
import { hasStarted, isValidTicketCount, ticketState } from './utils';

const now = new Date('2030-01-01T10:00:00Z');

describe('ticketState', () => {
  it('is open for a future event with seats', () =>
    expect(ticketState({ dateTime: '2030-01-02T10:00:00Z', seatsAvailable: 3 }, now)).toBe('open'));
  it('is sold-out when no seats remain', () =>
    expect(ticketState({ dateTime: '2030-01-02T10:00:00Z', seatsAvailable: 0 }, now)).toBe('sold-out'));
  it('is started when the time has passed, even with seats', () =>
    expect(ticketState({ dateTime: '2029-12-31T10:00:00Z', seatsAvailable: 3 }, now)).toBe('started'));
  it('treats the exact start time as started', () => expect(hasStarted('2030-01-01T10:00:00Z', now)).toBe(true));
});

describe('isValidTicketCount', () => {
  it.each([[1, 5, true], [5, 5, true], [0, 5, false], [6, 5, false], [1.5, 5, false], [NaN, 5, false]])(
    '%p of %p -> %p', (n, max, ok) => expect(isValidTicketCount(n, max)).toBe(ok));
});
