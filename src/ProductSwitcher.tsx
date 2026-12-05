/**
 * The product switcher (Integrata Standard §2.3): a button on the top bar that lists the Integrata products the person
 * can open — the current one marked — so they move between them (SmartAppt Gold → Integrata Ledger and back). Each
 * product passes the list it knows; a link opens in the same tab. AppFrame shows it when `products` is given.
 */
import { useEffect, useRef, useState } from 'react';
import { NavIcon } from './NavIcon.js';
import { kt } from './text.js';

export interface SwitcherProduct {
  /** Stable key ('gold', 'ledger'…). */
  key: string;
  name: string;
  /** One line under the name: the workspace, or what it is for. */
  note?: string;
  /** Where it opens; none for the current product. */
  href?: string;
  current?: boolean;
  icon?: string;
}

export function ProductSwitcher({ products, label }: { products: SwitcherProduct[]; label?: string }) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const title = label ?? kt('frame.products');
  useEffect(() => {
    if (!open) return;
    const away = (e: MouseEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false); };
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('mousedown', away);
    document.addEventListener('keydown', esc);
    return () => { document.removeEventListener('mousedown', away); document.removeEventListener('keydown', esc); };
  }, [open]);
  return (
    <div className="af-switch" ref={box}>
      <button type="button" className="af-hbtn" aria-label={title} title={title} aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen(!open)}>
        <NavIcon name="apps" size={18} />
      </button>
      {open && (
        <div className="af-switch-menu" role="menu" aria-label={title}>
          <div className="af-switch-title">{title}</div>
          {products.map((p) => {
            const body = (
              <>
                <span className="af-switch-ic"><NavIcon name={p.icon ?? 'workspace'} size={16} /></span>
                <span className="af-switch-text"><span className="af-switch-name">{p.name}</span>{p.note && <span className="af-switch-note">{p.note}</span>}</span>
                {p.current && <span className="af-switch-here">{kt('frame.current')}</span>}
              </>
            );
            return p.current || !p.href
              ? <div key={p.key} className="af-switch-item current" role="menuitem" aria-current={p.current ? 'page' : undefined}>{body}</div>
              : <a key={p.key} className="af-switch-item" role="menuitem" href={p.href}>{body}</a>;
          })}
        </div>
      )}
    </div>
  );
}
