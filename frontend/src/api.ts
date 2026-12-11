import type { BookingItem, EventInput, EventItem, SearchParams, User } from './types';

const BASE = (import.meta.env.VITE_API_URL as string | undefined) || '/api';
const TOKEN_KEY = 'stubby.token';

export const tokenStore = {
  get: () => localStorage.getItem(TOKEN_KEY),
  set: (t: string) => localStorage.setItem(TOKEN_KEY, t),
  clear: () => localStorage.removeItem(TOKEN_KEY),
};

/** Thrown for any non-2xx response; `message` is the server's error text. */
export class ApiError extends Error {
  constructor(public status: number, message: string) { super(message); }
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const token = tokenStore.get();
  let res: Response;
  try {
    res = await fetch(BASE + path, {
      ...init,
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
    });
  } catch {
    throw new ApiError(0, 'Cannot reach the server. Check that the API is running.');
  }
  if (res.status === 204) return undefined as T;
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError(res.status, data.error ?? 'Something went wrong');
  return data as T;
}

const json = (method: string, body?: unknown): RequestInit => ({ method, body: body ? JSON.stringify(body) : undefined });

export const api = {
  register: (b: { name: string; email: string; password: string }) =>
    request<{ token: string; user: User }>('/auth/register', json('POST', b)),
  login: (b: { email: string; password: string }) =>
    request<{ token: string; user: User }>('/auth/login', json('POST', b)),

  events: () => request<EventItem[]>('/events'),
  searchEvents: (p: SearchParams) => {
    const qs = new URLSearchParams(Object.entries(p).filter(([, v]) => v) as [string, string][]);
    return request<EventItem[]>(`/events/search?${qs}`);
  },
  createEvent: (e: EventInput) => request<EventItem>('/events', json('POST', e)),
  updateEvent: (id: number, e: EventInput) => request<EventItem>(`/events/${id}`, json('PUT', e)),
  deleteEvent: (id: number) => request<void>(`/events/${id}`, json('DELETE')),
  addSeats: (id: number, seats: number) => request<EventItem>(`/events/${id}/add-seats`, json('POST', { seats })),

  book: (id: number, tickets: number) => request(`/events/${id}/book`, json('POST', { tickets })),
  myBookings: () => request<BookingItem[]>('/bookings/me'),
  cancelBooking: (id: number) => request(`/bookings/${id}/cancel`, json('POST')),
};
