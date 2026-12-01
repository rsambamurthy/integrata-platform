/**
 * The signed-out page (sign-in, sign-up, password reset, invitations): one centred card on the soft background, with the
 * product's name above the title. Used by the Integrata account service and every product's own sign-in page.
 */
import type { ReactNode } from 'react';

export function PublicPage({ brand = 'Integrata', title, sub, children, foot, wide }: {
  brand?: ReactNode; title: ReactNode; sub?: ReactNode; children: ReactNode; foot?: ReactNode; wide?: boolean;
}) {
  return (
    <main className="public-page">
      <section className={`card pad public-card${wide ? ' wide' : ''}`}>
        <div className="public-brand">{brand}</div>
        <h1 className="public-title">{title}</h1>
        {sub && <p className="muted public-sub">{sub}</p>}
        {children}
      </section>
      {foot && <div className="public-foot small muted">{foot}</div>}
    </main>
  );
}
