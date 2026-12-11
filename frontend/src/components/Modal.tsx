import { ReactNode, useEffect } from 'react';

/** Accessible-enough modal: closes on Escape and on backdrop click. */
export default function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);
  return (
    <div role="dialog" aria-modal="true" aria-label={title}
         className="fixed inset-0 z-50 flex items-end justify-center bg-ink/60 p-4 sm:items-center"
         onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-2xl bg-mist p-6 shadow-xl">
        <h2 className="mb-4 text-2xl font-extrabold">{title}</h2>
        {children}
      </div>
    </div>
  );
}
