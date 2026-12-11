import { FormEvent, useState } from 'react';
import { api } from '../api';
import type { EventItem } from '../types';
import { toLocalInput } from '../utils';
import Modal from './Modal';
import { useToast } from '../toast';

const CATEGORIES = ['concert', 'conference', 'sports', 'theatre'];

/** Create (event undefined) or edit an event. */
export default function EventFormModal({ event, onClose, onSaved }: { event?: EventItem; onClose: () => void; onSaved: () => void }) {
  const [f, setF] = useState({
    code: event?.code ?? '', name: event?.name ?? '', venue: event?.venue ?? '',
    category: event?.category ?? 'concert',
    dateTime: event ? toLocalInput(event.dateTime) : '',
    price: String(event?.price ?? ''), seatsAvailable: String(event?.seatsAvailable ?? ''),
  });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const toast = useToast();
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value });

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true); setError('');
    const payload = {
      ...f,
      dateTime: f.dateTime ? new Date(f.dateTime).toISOString() : '',
      price: Number(f.price),
      seatsAvailable: Number(f.seatsAvailable),
    };
    try {
      event ? await api.updateEvent(event.id, payload) : await api.createEvent(payload);
      toast(event ? 'Event updated' : 'Event added');
      onSaved(); onClose();
    } catch (err) {
      setError((err as Error).message); setBusy(false);
    }
  }

  const input = (k: keyof typeof f, label: string, type = 'text', extra = {}) => (
    <div>
      <label htmlFor={k} className="label">{label}</label>
      <input id={k} type={type} className="field" required value={f[k]} onChange={set(k)} {...extra} />
    </div>
  );

  return (
    <Modal title={event ? 'Edit event' : 'Add event'} onClose={onClose}>
      <form onSubmit={submit} className="space-y-3">
        {input('code', 'Event code (must be unique)')}
        {input('name', 'Name')}
        {input('venue', 'Venue')}
        <div>
          <label htmlFor="category" className="label">Category</label>
          <select id="category" className="field" value={f.category} onChange={set('category')}>
            {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>
        {input('dateTime', 'Date and time', 'datetime-local')}
        <div className="grid grid-cols-2 gap-3">
          {input('price', 'Ticket price (₹)', 'number', { min: 0, step: '0.01' })}
          {input('seatsAvailable', 'Seats available', 'number', { min: 0, step: 1 })}
        </div>
        {error && <p role="alert" className="text-sm font-semibold text-coral">{error}</p>}
        <div className="flex justify-end gap-2 pt-2">
          <button type="button" className="btn-ghost" onClick={onClose}>Close</button>
          <button className="btn-primary" disabled={busy}>{busy ? 'Saving…' : 'Save event'}</button>
        </div>
      </form>
    </Modal>
  );
}
