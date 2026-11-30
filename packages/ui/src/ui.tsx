import { useEffect, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { kt } from './text.js';

/** Dialog with a coloured header, body and optional footer. Escape or a click outside closes it.
 *  Widths: normal 620px, `wide` 900px, `size="xl"` 1180px (comparisons and side-by-side forms). */
export function Modal({ title, onClose, children, footer, wide, size }: { title: string; onClose: () => void; children: ReactNode; footer?: ReactNode; wide?: boolean; size?: 'normal' | 'wide' | 'xl' }) {
  const width = size ?? (wide ? 'wide' : 'normal');
  useEffect(() => {
    const h = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, [onClose]);
  return (
    <div className="modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className={`modal ${width === 'normal' ? '' : `modal-${width}`}`} role="dialog" aria-modal="true" aria-label={title}>
        <div className="modal-head"><h3>{title}</h3><button className="icon-btn" onClick={onClose} aria-label={kt('common.close')}>✕</button></div>
        <div className="modal-body">{children}</div>
        {footer && <div className="modal-foot">{footer}</div>}
      </div>
    </div>
  );
}

export type AlertKind = 'info' | 'error' | 'success' | 'warning';
export function Alert({ kind = 'info', children }: { kind?: AlertKind; children: ReactNode }) {
  return <div className={`alert alert-${kind}`} role={kind === 'error' ? 'alert' : undefined}>{children}</div>;
}

export function Empty({ children }: { children: ReactNode }) {
  return <div className="empty">{children}</div>;
}

export type BadgeTone = 'neutral' | 'info' | 'success' | 'warning' | 'error' | 'accent';
/** A status badge coloured by meaning, not by status name. */
export function Badge({ tone = 'neutral', children }: { tone?: BadgeTone; children: ReactNode }) {
  return <span className={`badge badge-${tone}`}>{children}</span>;
}

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'danger-ghost';
/** Button with the standard variants; `busy` shows a small spinner and disables it. */
export function Button({ variant = 'primary', small, busy, className = '', children, disabled, type = 'button', ...rest }:
  ButtonHTMLAttributes<HTMLButtonElement> & { variant?: ButtonVariant; small?: boolean; busy?: boolean }) {
  return (
    <button type={type} className={`btn btn-${variant}${small ? ' btn-sm' : ''}${className ? ` ${className}` : ''}`} disabled={disabled || busy} {...rest}>
      {busy && <span className="spinner-sm" aria-hidden />}
      {children}
    </button>
  );
}

export const Spinner = ({ small }: { small?: boolean }) => <span className={small ? 'spinner-sm' : 'spinner'} role="status" aria-live="polite" />;
