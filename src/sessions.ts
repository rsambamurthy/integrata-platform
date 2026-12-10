/**
 * Sign-in sessions for every Integrata product (STANDARD.md §5.1: revocable server-side sessions). Lifted from the
 * account service, VendorGate and Quayly, which each had their own.
 *
 * - The cookie holds a random token; `kit_sessions` holds only its SHA-256, so a database leak signs nobody in.
 * - A session can be waiting for two-step sign-in (`mfaDone: false`) until `finishTwoStep`.
 * - Sessions end on expiry, after being idle, on sign-out, or for every device at once (`endAllFor`, e.g. after a
 *   password change). Ending is a delete, so it works with any number of app instances.
 * - The tables come from `runKitMigrations`.
 */
import crypto from 'node:crypto';
import type { NextFunction, Request, RequestHandler, Response } from 'express';
import { HttpError } from './http.js';
import type { SqlClient } from './migrations.js';

export interface SignedIn {
  /** SHA-256 of the cookie token (safe to log and to show as a device id). */
  id: string;
  userId: string;
  tenantId: string | null;
  mfaDone: boolean;
  /** How the person proved who they are: `pwd`, `otp`, `integrata`, `sso`… */
  amr: string[];
  /** Signed in through Integrata or another single sign-on. */
  sso: boolean;
  /** A platform (Integrata staff) session rather than a workspace one. */
  platform: boolean;
  createdAt: Date;
  lastSeenAt: Date;
  userAgent: string;
}

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express { interface Request { signedIn?: SignedIn } }
}

export interface SessionOptions {
  db: SqlClient;
  /** Cookie name, one per product and area (e.g. `dm_session`, `dm_platform`). */
  cookieName: string;
  /** Send the cookie over HTTPS only (true in production). */
  secure: boolean;
  /** Longest life of a session (default 14 days). */
  lifetimeMs?: number;
  /** A session not used for this long ends (default 3 days). */
  idleMs?: number;
}

export interface StartOptions {
  userId: string;
  tenantId?: string | null;
  mfaDone: boolean;
  amr?: string[];
  sso?: boolean;
  platform?: boolean;
}

export interface Sessions {
  cookieName: string;
  /** Sign the browser in (ending the session it had). */
  start(req: Request, res: Response, opts: StartOptions): Promise<SignedIn>;
  /** The session for this request, or undefined (none, unknown, expired or idle). */
  load(req: Request): Promise<SignedIn | undefined>;
  /** Same, from a cookie value. */
  fromToken(token: string | undefined): Promise<SignedIn | undefined>;
  finishTwoStep(id: string, amr: string[]): Promise<void>;
  /** Move the session to another workspace the person belongs to (the caller checks membership). */
  switchTenant(id: string, tenantId: string): Promise<void>;
  /** Sign this browser out. */
  end(req: Request, res: Response): Promise<void>;
  /** Sign a person out on every device, optionally keeping one session. Returns how many ended. */
  endAllFor(userId: string, opts?: { except?: string }): Promise<number>;
  /** The person's signed-in devices, newest first. */
  listFor(userId: string): Promise<SignedIn[]>;
  /** Delete expired rows (run daily from a job). */
  purgeExpired(): Promise<number>;
  /**
   * Middleware: 401 `SIGNED_OUT` without a session, 401 `TWO_STEP_PENDING` before two-step is done (unless
   * `allowPendingTwoStep`), 403 for the wrong kind of session (`platform`). Sets `req.signedIn`.
   */
  require(opts?: { allowPendingTwoStep?: boolean; platform?: boolean }): RequestHandler;
}

export const sha256 = (s: string) => crypto.createHash('sha256').update(s).digest('hex');
export const newToken = () => crypto.randomBytes(32).toString('base64url');

/** A cookie's value from the request header (no cookie-parser needed). */
export function readCookie(req: Request, name: string) {
  for (const part of (req.headers.cookie ?? '').split(';')) {
    const i = part.indexOf('=');
    if (i > 0 && part.slice(0, i).trim() === name) {
      try { return decodeURIComponent(part.slice(i + 1).trim()); } catch { return undefined; }
    }
  }
  return undefined;
}

const COLUMNS = 'id, user_id, tenant_id, mfa_done, amr, sso, platform, user_agent, created_at, last_seen_at, expires_at';
const toSignedIn = (r: any): SignedIn => ({
  id: r.id, userId: r.user_id, tenantId: r.tenant_id, mfaDone: r.mfa_done, amr: r.amr ?? [], sso: r.sso, platform: r.platform,
  createdAt: new Date(r.created_at), lastSeenAt: new Date(r.last_seen_at), userAgent: r.user_agent,
});

export function createSessions(opts: SessionOptions): Sessions {
  const { db, cookieName } = opts;
  const lifetimeMs = opts.lifetimeMs ?? 14 * 24 * 3600_000;
  const idleMs = opts.idleMs ?? 3 * 24 * 3600_000;
  const cookieOptions = { httpOnly: true, sameSite: 'lax' as const, secure: opts.secure, path: '/' };

  async function fromToken(token: string | undefined) {
    if (!token || token.length > 200) return undefined;
    const id = sha256(token);
    const { rows } = await db.query(`SELECT ${COLUMNS} FROM kit_sessions WHERE id = $1`, [id]);
    const r = rows[0];
    if (!r) return undefined;
    const now = Date.now();
    if (new Date(r.expires_at).getTime() <= now || new Date(r.last_seen_at).getTime() + idleMs <= now) {
      await db.query('DELETE FROM kit_sessions WHERE id = $1', [id]);
      return undefined;
    }
    // Write at most once a minute per session (don't write on every read).
    if (now - new Date(r.last_seen_at).getTime() > 60_000) {
      await db.query('UPDATE kit_sessions SET last_seen_at = now() WHERE id = $1', [id]);
      r.last_seen_at = new Date();
    }
    return toSignedIn(r);
  }

  const load = (req: Request) => fromToken(readCookie(req, cookieName));

  return {
    cookieName,
    fromToken,
    load,
    async start(req, res, o) {
      const old = readCookie(req, cookieName);
      if (old) await db.query('DELETE FROM kit_sessions WHERE id = $1', [sha256(old)]);
      const token = newToken();
      const { rows } = await db.query(
        `INSERT INTO kit_sessions (id, user_id, tenant_id, mfa_done, amr, sso, platform, user_agent, expires_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9) RETURNING ${COLUMNS}`,
        [sha256(token), o.userId, o.tenantId ?? null, o.mfaDone, o.amr ?? [], o.sso ?? false, o.platform ?? false,
          (req.get('user-agent') ?? '').slice(0, 300), new Date(Date.now() + lifetimeMs)]);
      res.cookie(cookieName, token, { ...cookieOptions, maxAge: lifetimeMs });
      return toSignedIn(rows[0]);
    },
    async finishTwoStep(id, amr) {
      await db.query('UPDATE kit_sessions SET mfa_done = true, amr = $2 WHERE id = $1', [id, amr]);
    },
    async switchTenant(id, tenantId) {
      await db.query('UPDATE kit_sessions SET tenant_id = $2 WHERE id = $1', [id, tenantId]);
    },
    async end(req, res) {
      const token = readCookie(req, cookieName);
      if (token) await db.query('DELETE FROM kit_sessions WHERE id = $1', [sha256(token)]);
      res.clearCookie(cookieName, cookieOptions);
    },
    async endAllFor(userId, o = {}) {
      const { rows } = await db.query('DELETE FROM kit_sessions WHERE user_id = $1 AND id <> $2 RETURNING id', [userId, o.except ?? '']);
      return rows.length;
    },
    async listFor(userId) {
      const { rows } = await db.query(`SELECT ${COLUMNS} FROM kit_sessions WHERE user_id = $1 AND expires_at > now() ORDER BY last_seen_at DESC`, [userId]);
      return rows.map(toSignedIn);
    },
    async purgeExpired() {
      const { rows } = await db.query('DELETE FROM kit_sessions WHERE expires_at <= now() OR last_seen_at <= now() - ($1 || \' milliseconds\')::interval RETURNING id', [String(idleMs)]);
      return rows.length;
    },
    require(o = {}) {
      return async (req: Request, _res: Response, next: NextFunction) => {
        try {
          const s = await load(req);
          if (!s) throw new HttpError(401, 'Please sign in.', undefined, 'SIGNED_OUT');
          if (!s.mfaDone && !o.allowPendingTwoStep) throw new HttpError(401, 'Finish two-step sign-in first.', undefined, 'TWO_STEP_PENDING');
          if ((o.platform ?? false) !== s.platform) throw new HttpError(403, 'This sign-in cannot open this page.', undefined, 'WRONG_SESSION');
          req.signedIn = s;
          next();
        } catch (e) { next(e); }
      };
    },
  };
}
