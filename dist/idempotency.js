/**
 * Idempotency-Key on public API writes (§4.2): the same key (per workspace) within 24 hours gets the first answer again;
 * the same key with a different body is refused; a key still being worked on gets 409. The product supplies the store
 * (a table); `memoryStore()` is for tests and single-instance tools.
 */
import crypto from 'node:crypto';
import { ApiError } from './errors.js';
const hashRequest = (req) => crypto.createHash('sha256').update(`${req.method} ${req.originalUrl.split('?')[0]} ${JSON.stringify(req.body ?? null)}`).digest('hex');
export function idempotency(opts) {
    const ttl = (opts.ttlHours ?? 24) * 3600_000;
    return (req, res, next) => {
        if (!['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method))
            return next();
        const key = req.get('idempotency-key');
        if (!key)
            return next();
        if (!/^[A-Za-z0-9_.:-]{8,200}$/.test(key))
            return next(new ApiError(400, 'Idempotency-Key must be 8–200 letters, digits or _ . : -', 'IDEMPOTENCY_KEY_INVALID'));
        const scope = opts.scope(req), hash = hashRequest(req);
        (async () => {
            const seen = await opts.store.get(scope, key);
            if (seen && Date.now() - seen.createdAt.getTime() < ttl) {
                if (seen.requestHash !== hash)
                    throw new ApiError(422, 'This Idempotency-Key was used with a different request', 'IDEMPOTENCY_MISMATCH');
                if (seen.status === null)
                    throw new ApiError(409, 'A request with this Idempotency-Key is still being processed', 'IDEMPOTENCY_IN_PROGRESS');
                res.set('Idempotent-Replayed', 'true');
                return res.status(seen.status).json(seen.body);
            }
            if (seen)
                await opts.store.release(scope, key);
            if (!(await opts.store.begin(scope, key, hash)))
                throw new ApiError(409, 'A request with this Idempotency-Key is still being processed', 'IDEMPOTENCY_IN_PROGRESS');
            const json = res.json.bind(res);
            // The answer is stored before it is sent, so a client that retries as soon as it has the answer gets the same
            // answer back, never "still being processed". If storing fails the answer is still sent.
            res.json = (body) => {
                const done = res.statusCode >= 500 ? opts.store.release(scope, key) : opts.store.finish(scope, key, res.statusCode, body);
                done.then(() => json(body), () => json(body));
                return res;
            };
            res.on('close', () => { if (!res.writableFinished)
                opts.store.release(scope, key).catch(() => { }); });
            next();
        })().catch(next);
    };
}
export function memoryStore() {
    const m = new Map();
    const k = (s, key) => `${s}\u0000${key}`;
    return {
        async get(s, key) { return m.get(k(s, key)) ?? null; },
        async begin(s, key, requestHash) { if (m.has(k(s, key)))
            return false; m.set(k(s, key), { requestHash, status: null, body: null, createdAt: new Date() }); return true; },
        async finish(s, key, status, body) { const r = m.get(k(s, key)); if (r)
            Object.assign(r, { status, body }); },
        async release(s, key) { m.delete(k(s, key)); },
    };
}
/** The table `sqlStore` uses; run once in a migration (the scope is the workspace / company id). */
export const IDEMPOTENCY_TABLE_SQL = `CREATE TABLE IF NOT EXISTS api_idempotency (
  scope text NOT NULL,
  key text NOT NULL,
  request_hash text NOT NULL,
  status integer,
  body jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (scope, key)
)`;
/**
 * The Idempotency-Key store in PostgreSQL (table `api_idempotency`, see IDEMPOTENCY_TABLE_SQL), for any product that
 * has a pg pool. `sweep()` drops answers older than 25 hours; run it from a daily job.
 */
export function sqlStore(query, table = 'api_idempotency') {
    if (!/^[a-z_][a-z0-9_]*$/.test(table))
        throw new Error('sqlStore: table must be a plain lower-case name');
    return {
        async get(scope, key) {
            const { rows } = await query(`SELECT request_hash, status, body, created_at FROM ${table} WHERE scope = $1 AND key = $2`, [scope, key]);
            const r = rows[0];
            return r ? { requestHash: String(r.request_hash), status: r.status ?? null, body: r.body ?? null, createdAt: new Date(r.created_at) } : null;
        },
        async begin(scope, key, requestHash) {
            const { rowCount } = await query(`INSERT INTO ${table} (scope, key, request_hash) VALUES ($1, $2, $3) ON CONFLICT DO NOTHING`, [scope, key, requestHash]);
            return (rowCount ?? 0) > 0;
        },
        async finish(scope, key, status, body) {
            await query(`UPDATE ${table} SET status = $3, body = $4 WHERE scope = $1 AND key = $2`, [scope, key, status, JSON.stringify(body ?? null)]);
        },
        async release(scope, key) { await query(`DELETE FROM ${table} WHERE scope = $1 AND key = $2`, [scope, key]); },
        async sweep() { await query(`DELETE FROM ${table} WHERE created_at < now() - interval '25 hours'`, []); },
    };
}
