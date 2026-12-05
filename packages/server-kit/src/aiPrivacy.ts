/**
 * AI privacy mode (Integrata Standard §5.4), lifted from VendorGate so every product uses one copy:
 *  - `leaks(payload, ids)`: the guard — true if any identifying value is about to be sent;
 *  - `pseudonymise(text, ids)` / `reidentify(text, tokens)`: swap identifying values for [VALUE-n] before sending, and put
 *    them back in what the AI writes.
 * The product decides what identifies a record (`identifiers` helps build the set: values of 4+ characters, lower-cased).
 */
import { logger } from './logger.js';

const TOKEN = /\[(supplier|other-\d+|value-\d+)\]/g;
const esc = (x: string) => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const wordRe = (x: string, flags = 'u') => new RegExp(`(^|[^\\p{L}\\p{N}])${esc(x)}($|[^\\p{L}\\p{N}])`, flags);

/** The set of identifying values from any list (names, numbers, emails…); blanks and values under 4 characters are skipped. */
export function identifiers(...values: unknown[]): Set<string> {
  const out = new Set<string>();
  for (const v of values.flat(2)) { const t = String(v ?? '').trim(); if (t.length >= 4) out.add(t.toLowerCase()); }
  return out;
}

/** True if any identifying value appears in the payload (as whole words; the tokens themselves don't count). */
export function leaks(payload: unknown, ids: Set<string>, what = 'AI payload') {
  const text = (typeof payload === 'string' ? payload : JSON.stringify(payload)).toLowerCase().replace(TOKEN, ' ');
  for (const id of ids) {
    for (const form of new Set([id, JSON.stringify(id).slice(1, -1)])) {
      if (wordRe(form).test(text)) { logger.warn(`privacy guard: identifying data found in the ${what} — not sent`); return true; }
    }
  }
  return false;
}

/** Replace identifying values in free text with [VALUE-n] (numbered in order of appearance); `tokens` puts them back. */
export function pseudonymise(text: string, ids: Set<string>, tokens: Record<string, string> = {}) {
  const hits: { start: number; end: number }[] = [];
  for (const id of [...ids].sort((a, b) => b.length - a.length)) {
    for (const m of text.matchAll(wordRe(id, 'giu'))) {
      const start = (m.index ?? 0) + m[1].length, end = start + m[0].length - m[1].length - m[2].length;
      if (!hits.some((h) => start < h.end && end > h.start)) hits.push({ start, end });
    }
  }
  hits.sort((a, b) => a.start - b.start);
  let n = Object.keys(tokens).filter((k) => k.startsWith('[VALUE-')).length;
  let out = '', at = 0;
  for (const h of hits) {
    const original = text.slice(h.start, h.end);
    const tok = Object.entries(tokens).find(([, val]) => val.toLowerCase() === original.toLowerCase())?.[0] ?? `[VALUE-${++n}]`;
    tokens[tok] ??= original;
    out += text.slice(at, h.start) + tok; at = h.end;
  }
  return { text: out + text.slice(at), tokens };
}

/** Put the real values back into what the AI wrote. */
export const reidentify = (text: string, tokens: Record<string, string>) => Object.entries(tokens).reduce((t, [k, val]) => t.split(k).join(val), text);
