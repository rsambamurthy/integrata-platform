/** Short messages in the corner after an action ("Saved", or an error). Taken from Quayly. */
import { createContext, useCallback, useContext, useState, type ReactNode } from 'react';

export type ToastType = 'ok' | 'success' | 'error';
type Push = (text: ReactNode, type?: ToastType) => void;
const ToastCtx = createContext<Push>(() => {});

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<{ id: number; text: ReactNode; type: ToastType }[]>([]);
  const push = useCallback<Push>((text, type = 'ok') => {
    const id = Math.random();
    setItems((x) => [...x, { id, text, type }]);
    setTimeout(() => setItems((x) => x.filter((i) => i.id !== id)), type === 'error' ? 7000 : 3500);
  }, []);
  return (
    <ToastCtx.Provider value={push}>
      {children}
      <div className="toasts" role="status" aria-live="polite">{items.map((t) => <div key={t.id} className={`toast toast-${t.type}`}>{t.text}</div>)}</div>
    </ToastCtx.Provider>
  );
}

/** const toast = useToast(); toast('Saved'); toast(e.message, 'error'); */
export const useToast = () => useContext(ToastCtx);
