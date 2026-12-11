import { createContext, ReactNode, useCallback, useContext, useState } from 'react';

type Kind = 'ok' | 'error';
const Ctx = createContext<(msg: string, kind?: Kind) => void>(() => {});

/** Minimal toast system: confirms actions and surfaces server errors. */
export function ToastProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<{ msg: string; kind: Kind } | null>(null);
  const show = useCallback((msg: string, kind: Kind = 'ok') => {
    setToast({ msg, kind });
    setTimeout(() => setToast(null), 4000);
  }, []);
  return (
    <Ctx.Provider value={show}>
      {children}
      <div aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-4 z-50 flex justify-center px-4">
        {toast && (
          <div className={`pointer-events-auto rounded-full px-5 py-3 text-sm font-semibold shadow-lg ${toast.kind === 'ok' ? 'bg-ink text-white' : 'bg-coral text-white'}`}>
            {toast.msg}
          </div>
        )}
      </div>
    </Ctx.Provider>
  );
}
export const useToast = () => useContext(Ctx);
