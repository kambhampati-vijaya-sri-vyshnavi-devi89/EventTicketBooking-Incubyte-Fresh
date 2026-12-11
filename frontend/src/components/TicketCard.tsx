import type { ReactNode } from 'react';
import type { EventItem } from '../types';
import { formatDateTime, formatPrice, ticketState } from '../utils';

const CATEGORY_STYLE: Record<string, string> = {
  concert: 'bg-iris-soft text-iris-dark',
  conference: 'bg-sky-100 text-sky-900',
  sports: 'bg-emerald-100 text-emerald-900',
  theatre: 'bg-rose-100 text-rose-900',
};

/** An event rendered as a ticket: details on the left, price stub on the right. */
export default function TicketCard({ event, actions }: { event: EventItem; actions: ReactNode }) {
  const state = ticketState(event);
  const low = state === 'open' && event.seatsAvailable <= 10;
  return (
    <article className="ticket flex flex-col overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-ink/10 sm:flex-row">
      <div className="flex-1 p-5">
        <span className={`rounded-full px-3 py-1 text-xs font-semibold capitalize ${CATEGORY_STYLE[event.category] ?? 'bg-ink/10'}`}>
          {event.category}
        </span>
        <h3 className="mt-3 text-xl font-extrabold leading-tight">{event.name}</h3>
        <p className="mt-1 text-sm text-ink/70">{event.venue}</p>
        <p className="mt-3 text-sm font-semibold">{formatDateTime(event.dateTime)}</p>
        <p className={`mt-1 text-sm ${low ? 'font-semibold text-coral' : 'text-ink/60'}`}>
          {state === 'started' ? 'Event has started'
            : state === 'sold-out' ? 'Sold out'
            : low ? `Only ${event.seatsAvailable} left` : `${event.seatsAvailable} seats left`}
        </p>
        <p className="mt-0.5 text-xs text-ink/40">Code {event.code}</p>
      </div>
      <div className="ticket-stub flex flex-row items-center justify-between gap-3 bg-stub/30 p-5 sm:w-44 sm:flex-col sm:justify-center">
        <div className="text-left sm:text-center">
          <p className="text-xs text-ink/60">per ticket</p>
          <p className="font-display text-2xl font-extrabold">{formatPrice(event.price)}</p>
        </div>
        <div className="flex flex-wrap justify-end gap-2 sm:justify-center">{actions}</div>
      </div>
    </article>
  );
}
