import { FormEvent, useState } from 'react';
import { api } from '../api';
import type { EventItem } from '../types';
import { formatPrice, isValidTicketCount } from '../utils';
import Modal from './Modal';
import { useToast } from '../toast';

export default function BookModal({ event, onClose, onBooked }: { event: EventItem; onClose: () => void; onBooked: () => void }) {
  const [count, setCount] = useState(1);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const toast = useToast();
  const valid = isValidTicketCount(count, event.seatsAvailable);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!valid) return;
    setBusy(true); setError('');
    try {
      await api.book(event.id, count);
      toast(`Booked ${count} ticket${count > 1 ? 's' : ''} for ${event.name}`);
      onBooked(); onClose();
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  }

  return (
    <Modal title={`Book ${event.name}`} onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        <div>
          <label htmlFor="tickets" className="label">Number of tickets (max {event.seatsAvailable})</label>
          <input id="tickets" type="number" min={1} max={event.seatsAvailable} step={1} className="field"
                 value={Number.isNaN(count) ? '' : count} onChange={(e) => setCount(e.target.valueAsNumber)} autoFocus />
          {!valid && <p className="mt-1 text-sm text-coral">Enter a whole number from 1 to {event.seatsAvailable}.</p>}
        </div>
        <p className="flex items-baseline justify-between rounded-xl bg-stub/30 px-4 py-3">
          <span className="text-sm">Total</span>
          <span className="font-display text-2xl font-extrabold">{valid ? formatPrice(count * event.price) : '—'}</span>
        </p>
        {error && <p role="alert" className="text-sm font-semibold text-coral">{error}</p>}
        <div className="flex justify-end gap-2">
          <button type="button" className="btn-ghost" onClick={onClose}>Close</button>
          <button className="btn-primary" disabled={!valid || busy}>{busy ? 'Booking…' : 'Confirm booking'}</button>
        </div>
      </form>
    </Modal>
  );
}
