import { FormEvent, useState } from 'react';
import { api } from '../api';
import type { EventItem } from '../types';
import Modal from './Modal';
import { useToast } from '../toast';

export default function AddSeatsModal({ event, onClose, onSaved }: { event: EventItem; onClose: () => void; onSaved: () => void }) {
  const [seats, setSeats] = useState(10);
  const [error, setError] = useState('');
  const toast = useToast();
  const valid = Number.isInteger(seats) && seats >= 1;

  async function submit(e: FormEvent) {
    e.preventDefault();
    try {
      const updated = await api.addSeats(event.id, seats);
      toast(`${event.name} now has ${updated.seatsAvailable} seats`);
      onSaved(); onClose();
    } catch (err) { setError((err as Error).message); }
  }

  return (
    <Modal title={`Add seats to ${event.name}`} onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        <p className="text-sm text-ink/70">Currently {event.seatsAvailable} seats available.</p>
        <div>
          <label htmlFor="seats" className="label">Seats to add</label>
          <input id="seats" type="number" min={1} step={1} className="field" autoFocus
                 value={Number.isNaN(seats) ? '' : seats} onChange={(e) => setSeats(e.target.valueAsNumber)} />
        </div>
        {error && <p role="alert" className="text-sm font-semibold text-coral">{error}</p>}
        <div className="flex justify-end gap-2">
          <button type="button" className="btn-ghost" onClick={onClose}>Close</button>
          <button className="btn-primary" disabled={!valid}>Add seats</button>
        </div>
      </form>
    </Modal>
  );
}
