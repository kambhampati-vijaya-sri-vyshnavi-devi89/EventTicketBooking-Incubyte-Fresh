import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api';
import { useToast } from '../toast';
import type { BookingItem } from '../types';
import { formatDateTime, formatPrice } from '../utils';

export default function BookingsPage() {
  const [items, setItems] = useState<BookingItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const toast = useToast();

  const load = useCallback(async () => {
    try { setItems(await api.myBookings()); setError(''); }
    catch (e) { setError((e as Error).message); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { load(); }, [load]);

  async function cancel(b: BookingItem) {
    if (!window.confirm(`Cancel ${b.tickets} ticket(s) for ${b.event.name}?`)) return;
    try { await api.cancelBooking(b.id); toast('Booking cancelled'); await load(); }
    catch (e) { toast((e as Error).message, 'error'); }
  }

  return (
    <main className="mx-auto max-w-4xl px-4 py-8">
      <h1 className="text-4xl font-extrabold tracking-tight">My bookings</h1>
      {loading && <p className="py-10 text-center text-ink/60">Loading…</p>}
      {error && <p role="alert" className="mt-4 rounded-xl bg-coral/10 p-4 font-semibold text-coral">{error}</p>}
      {!loading && !error && items.length === 0 && (
        <p className="py-10 text-center text-ink/60">No bookings yet. <Link className="font-semibold text-iris underline" to="/">Find an event</Link>.</p>
      )}
      <ul className="mt-6 space-y-3">
        {items.map((b) => (
          <li key={b.id} className={`flex flex-col gap-3 rounded-2xl bg-white p-5 ring-1 ring-ink/10 sm:flex-row sm:items-center sm:justify-between ${b.status === 'CANCELLED' ? 'opacity-60' : ''}`}>
            <div>
              <h2 className="text-xl font-extrabold">{b.event.name}</h2>
              <p className="text-sm text-ink/70">{b.event.venue} · {formatDateTime(b.event.dateTime)}</p>
              <p className="mt-1 text-sm">
                {b.tickets} ticket{b.tickets > 1 && 's'} · <strong>{formatPrice(b.totalPrice)}</strong>
                <span className={`ml-3 rounded-full px-2.5 py-0.5 text-xs font-semibold ${b.status === 'CONFIRMED' ? 'bg-emerald-100 text-emerald-900' : 'bg-ink/10'}`}>
                  {b.status === 'CONFIRMED' ? 'Confirmed' : 'Cancelled'}
                </span>
              </p>
              <p className="text-xs text-ink/40">Booked {formatDateTime(b.bookedAt)}</p>
            </div>
            {b.canCancel && <button className="btn-danger" onClick={() => cancel(b)}>Cancel booking</button>}
          </li>
        ))}
      </ul>
    </main>
  );
}
