export type Role = 'USER' | 'ADMIN';
export type BookingStatus = 'CONFIRMED' | 'CANCELLED';

export interface User {
  id: number;
  name: string;
  email: string;
  passwordHash: string;
  role: Role;
}

export interface EventRecord {
  id: number;
  code: string;
  name: string;
  venue: string;
  category: string;
  dateTime: string; // ISO-8601 UTC
  price: number;
  seatsAvailable: number;
}

export interface Booking {
  id: number;
  userId: number;
  eventId: number;
  tickets: number;
  totalPrice: number;
  bookedAt: string;
  status: BookingStatus;
}

export interface BookingWithEvent extends Booking {
  event: Pick<EventRecord, 'code' | 'name' | 'venue' | 'category' | 'dateTime'>;
  canCancel: boolean;
}

export interface SearchFilters {
  name?: string;
  venue?: string;
  category?: string;
  from?: string;
  to?: string;
  minPrice?: number;
  maxPrice?: number;
}

/** Authenticated user attached to the request by the auth middleware. */
export interface AuthUser {
  id: number;
  role: Role;
}

/** Injectable clock so time-dependent rules are testable. */
export type Clock = () => Date;
