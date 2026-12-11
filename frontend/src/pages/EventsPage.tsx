import { useCallback, useEffect, useState } from 'react';
import { api } from '../api';
import BookModal from '../components/BookModal';
import TicketCard from '../components/TicketCard';
import type { EventItem, SearchParams } from '../types';
import { ticketState } from '../utils';

const EMPTY: SearchParams = { name: '', venue: '', category: '', from: '', to: '', minPrice: '', maxPrice: '' };

export default function EventsPage() {
  const [events, setEvents] = useState<EventItem[]>([]);
  const [filters, setFilters] = useState<SearchParams>(EMPTY);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [booking, setBooking] = useState<EventItem | null>(null);

  const load = useCallback(async (f: SearchParams) => {
    setLoading(true); setError('');
    try {
      const hasFilter = Object.values(f).some(Boolean);
      setEvents(hasFilter ? await api.searchEvents(f) : await api.events());
    } catch (e) { setError((e as Error).message); }
    finally { setLoading(false); }
  }, []);

  // Debounce so typing in the filters doesn't fire a request per keystroke.
  useEffect(() => {
    const t = setTimeout(() => load(filters), 300);
    return () => clearTimeout(t);
  }, [filters, load]);

  const set = (k: keyof SearchParams) => (e: { target: { value: string } }) => setFilters({ ...filters, [k]: e.target.value });

  return (
    <main className="mx-auto max-w-6xl px-4 py-8">
      <h1 className="text-4xl font-extrabold tracking-tight">Upcoming events</h1>

      <form className="mt-6 grid gap-3 rounded-2xl bg-white p-4 ring-1 ring-ink/10 sm:grid-cols-2 lg:grid-cols-4"
            onSubmit={(e) => e.preventDefault()} aria-label="Search and filter events">
        <input aria-label="Event name" placeholder="Event name" className="field" value={filters.name} onChange={set('name')} />
        <input aria-label="Venue" placeholder="Venue" className="field" value={filters.venue} onChange={set('venue')} />
        <select aria-label="Category" className="field" value={filters.category} onChange={set('category')}>
          <option value="">All categories</option>
          {['concert', 'conference', 'sports', 'theatre'].map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
        <div className="flex gap-2">
          <input aria-label="Minimum price" type="number" min={0} placeholder="Min ₹" className="field" value={filters.minPrice} onChange={set('minPrice')} />
          <input aria-label="Maximum price" type="number" min={0} placeholder="Max ₹" className="field" value={filters.maxPrice} onChange={set('maxPrice')} />
        </div>
        <label className="text-sm">From <input type="date" className="field mt-1" value={filters.from} onChange={set('from')} /></label>
        <label className="text-sm">To <input type="date" className="field mt-1" value={filters.to} onChange={set('to')} /></label>
        <div className="flex items-end sm:col-span-2">
          <button type="button" className="btn-ghost" onClick={() => setFilters(EMPTY)}>Clear filters</button>
        </div>
      </form>

      <section className="mt-6 space-y-4" aria-live="polite">
        {loading && <p className="py-10 text-center text-ink/60">Loading events…</p>}
        {error && <p role="alert" className="rounded-xl bg-coral/10 p-4 font-semibold text-coral">{error}</p>}
        {!loading && !error && events.length === 0 && (
          <p className="py-10 text-center text-ink/60">No events match. Try clearing a filter.</p>
        )}
        {!loading && events.map((e) => {
          const state = ticketState(e);
          return (
            <TicketCard key={e.id} event={e} actions={
              <button className="btn-primary" disabled={state !== 'open'} onClick={() => setBooking(e)}>
                {state === 'sold-out' ? 'Sold out' : state === 'started' ? 'Started' : 'Book'}
              </button>
            } />
          );
        })}
      </section>

      {booking && <BookModal event={booking} onClose={() => setBooking(null)} onBooked={() => load(filters)} />}
    </main>
  );
}
