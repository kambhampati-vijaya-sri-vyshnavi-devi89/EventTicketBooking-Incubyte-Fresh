export type Role = 'USER' | 'ADMIN';
export interface User { id: number; name: string; email: string; role: Role; }
export interface EventItem {
  id: number; code: string; name: string; venue: string; category: string;
  dateTime: string; price: number; seatsAvailable: number;
}
export interface EventInput extends Omit<EventItem, 'id'> {}
export interface BookingItem {
  id: number; eventId: number; tickets: number; totalPrice: number; bookedAt: string;
  status: 'CONFIRMED' | 'CANCELLED'; canCancel: boolean;
  event: { code: string; name: string; venue: string; category: string; dateTime: string };
}
export interface SearchParams {
  name?: string; venue?: string; category?: string; from?: string; to?: string;
  minPrice?: string; maxPrice?: string;
}
