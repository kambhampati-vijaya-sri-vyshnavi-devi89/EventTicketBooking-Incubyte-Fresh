import { useCallback, useEffect, useState } from 'react';
import { api } from '../api';
import AddSeatsModal from '../components/AddSeatsModal';
import EventFormModal from '../components/EventFormModal';
import TicketCard from '../components/TicketCard';
import { useToast } from '../toast';
import type { EventItem } from '../types';

type Dialog = { kind: 'form'; event?: EventItem } | { kind: 'seats'; event: EventItem } | null;

export default function AdminPage() {
  const [events, setEvents] = useState<EventItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [dialog, setDialog] = useState<Dialog>(null);
  const toast = useToast();

  const load = useCallback(async () => {
    try { setEvents(await api.events()); setError(''); }
    catch (e) { setError((e as Error).message); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { load(); }, [load]);

  async function remove(e: EventItem) {
    if (!window.confirm(`Delete "${e.name}"? Its bookings will be deleted too.`)) return;
    try { await api.deleteEvent(e.id); toast('Event deleted'); await load(); }
    catch (err) { toast((err as Error).message, 'error'); }
  }

  return (
    <main className="mx-auto max-w-6xl px-4 py-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-4xl font-extrabold tracking-tight">Manage events</h1>
        <button className="btn-primary" onClick={() => setDialog({ kind: 'form' })}>Add event</button>
      </div>
      {loading && <p className="py-10 text-center text-ink/60">Loading…</p>}
      {error && <p role="alert" className="mt-4 rounded-xl bg-coral/10 p-4 font-semibold text-coral">{error}</p>}
      {!loading && !error && events.length === 0 && <p className="py-10 text-center text-ink/60">No upcoming events. Add the first one.</p>}
      <div className="mt-6 space-y-4">
        {events.map((e) => (
          <TicketCard key={e.id} event={e} actions={
            <>
              <button className="btn-ghost" onClick={() => setDialog({ kind: 'form', event: e })}>Edit</button>
              <button className="btn-ghost" onClick={() => setDialog({ kind: 'seats', event: e })}>Add seats</button>
              <button className="btn-danger" onClick={() => remove(e)}>Delete</button>
            </>
          } />
        ))}
      </div>
      {dialog?.kind === 'form' && <EventFormModal event={dialog.event} onClose={() => setDialog(null)} onSaved={load} />}
      {dialog?.kind === 'seats' && <AddSeatsModal event={dialog.event} onClose={() => setDialog(null)} onSaved={load} />}
    </main>
  );
}
