/** True once the event's start time has been reached. */
export const hasStarted = (dateTime: string, now: Date = new Date()) => new Date(dateTime) <= now;

export type TicketState = 'open' | 'sold-out' | 'started';

/** Decides whether the Book button is usable. Started wins over sold-out. */
export function ticketState(e: { dateTime: string; seatsAvailable: number }, now: Date = new Date()): TicketState {
  if (hasStarted(e.dateTime, now)) return 'started';
  return e.seatsAvailable < 1 ? 'sold-out' : 'open';
}

export const formatPrice = (n: number) =>
  new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 2 }).format(n);

export const formatDateTime = (iso: string) =>
  new Date(iso).toLocaleString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });

/** ISO string -> value for <input type="datetime-local"> in local time. */
export function toLocalInput(iso: string): string {
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

/** A valid ticket count is a whole number between 1 and the seats left. */
export const isValidTicketCount = (n: number, max: number) => Number.isInteger(n) && n >= 1 && n <= max;
