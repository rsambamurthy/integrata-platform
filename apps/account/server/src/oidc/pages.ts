/**
 * The few pages oidc-provider renders on the server (sign-out question, errors). They reuse the screens' built CSS (the
 * kit's styles) by copying the stylesheet links from the built index.html, so they look like the rest of the service.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
export const webDist = path.resolve(here, '../../../web/dist');

let links: string | undefined;
function styles() {
  if (links === undefined) {
    try {
      const html = fs.readFileSync(path.join(webDist, 'index.html'), 'utf8');
      links = (html.match(/<link[^>]+rel="stylesheet"[^>]*>/g) ?? []).join('');
    } catch { links = ''; }
  }
  return links;
}

export const esc = (s: unknown) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));

/** A centred card page (no scripts unless `script` names a file served from the screens' build). */
export function page(title: string, body: string, script?: string) {
  return `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)} · Integrata</title>${styles()}</head>
<body><main class="public-page"><section class="card pad public-card"><div class="public-brand">Integrata</div><h1 class="h2">${esc(title)}</h1>${body}</section></main>
${script ? `<script src="${esc(script)}" defer></script>` : ''}</body></html>`;
}
