const MESSAGE = 'Too many attempts. Please wait a few minutes and try again.';
const stores = new Set();
function store() { const m = new Map(); stores.add(m); return m; }
let sweeper;
function sweep() {
    if (sweeper)
        return;
    sweeper = setInterval(() => {
        const cutoff = Date.now() - 24 * 60 * 60 * 1000;
        for (const m of stores)
            for (const [k, v] of m)
                if (!v.some((t) => t > cutoff))
                    m.delete(k);
    }, 10 * 60 * 1000);
    sweeper.unref();
}
/** At most `max` requests per `windowMs` for each key (default: caller's address + path). */
export function rateLimit({ windowMs = 15 * 60_000, max = 10, key = (req) => `${req.ip}|${req.baseUrl}${req.path}`, message = MESSAGE } = {}) {
    const hits = store();
    sweep();
    return (req, res, next) => {
        const k = key(req);
        const now = Date.now();
        const list = (hits.get(k) ?? []).filter((t) => t > now - windowMs);
        if (list.length >= max) {
            res.setHeader('Retry-After', String(Math.ceil((list[0] + windowMs - now) / 1000)));
            res.status(429).json({ error: message, code: 'RATE_LIMITED' });
            return;
        }
        list.push(now);
        hits.set(k, list);
        next();
    };
}
/**
 * Counts only failures (e.g. wrong passwords for one account from any address): `check` refuses once `max` failures were
 * recorded in the window, `fail(key)` records one, `clear(key)` forgets them after a success.
 */
export function failureLimit({ windowMs = 15 * 60_000, max = 20 } = {}) {
    const fails = store();
    sweep();
    const recent = (k) => (fails.get(k) ?? []).filter((t) => t > Date.now() - windowMs);
    return {
        blocked: (k) => recent(k).length >= max,
        fail: (k) => { fails.set(k, [...recent(k), Date.now()]); },
        clear: (k) => { fails.delete(k); },
    };
}
