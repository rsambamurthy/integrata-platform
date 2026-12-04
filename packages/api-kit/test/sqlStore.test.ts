import { describe, expect, it } from 'vitest';
import { sqlStore, type SqlQuery } from '../src/index.js';

/** A stand-in for pg that understands the five statements sqlStore sends. */
function fakePg() {
  const rows = new Map<string, Record<string, unknown>>();
  const seen: string[] = [];
  const query: SqlQuery = async (text, p) => {
    seen.push(text.split(' ')[0]);
    const k = `${p[0]}|${p[1]}`;
    if (text.startsWith('SELECT')) return { rows: rows.has(k) ? [rows.get(k)!] : [] };
    if (text.startsWith('INSERT')) { if (rows.has(k)) return { rows: [], rowCount: 0 }; rows.set(k, { request_hash: p[2], status: null, body: null, created_at: new Date().toISOString() }); return { rows: [], rowCount: 1 }; }
    if (text.startsWith('UPDATE')) { Object.assign(rows.get(k)!, { status: p[2], body: JSON.parse(String(p[3])) }); return { rows: [], rowCount: 1 }; }
    if (text.startsWith('DELETE FROM api_idempotency WHERE scope')) { rows.delete(k); return { rows: [], rowCount: 1 }; }
    return { rows: [], rowCount: 0 };
  };
  return { query, seen };
}

describe('sqlStore', () => {
  it('claims a key once, keeps the answer and lets a failed claim go', async () => {
    const pg = fakePg();
    const s = sqlStore(pg.query);
    expect(await s.get('co1', 'key-12345678')).toBeNull();
    expect(await s.begin('co1', 'key-12345678', 'h1')).toBe(true);
    expect(await s.begin('co1', 'key-12345678', 'h1')).toBe(false);
    await s.finish('co1', 'key-12345678', 201, { id: 'v1' });
    expect(await s.get('co1', 'key-12345678')).toMatchObject({ requestHash: 'h1', status: 201, body: { id: 'v1' } });
    await s.release('co1', 'key-12345678');
    expect(await s.get('co1', 'key-12345678')).toBeNull();
    await s.sweep();
    expect(pg.seen).toContain('DELETE');
  });

  it('refuses a table name that is not a plain name', () => {
    expect(() => sqlStore(fakePg().query, 'x; drop table y')).toThrow(/plain/);
  });
});
