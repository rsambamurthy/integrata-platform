/**
 * Sign-in sessions on the account site. The cookie holds a random id; the table its SHA-256. A session is "pending" until
 * two-step sign-in is done (or set up, when the company requires it). Products never see this cookie: they get tokens.
 */
import type { NextFunction, Request, Response } from 'express';
import { and, eq, lt } from 'drizzle-orm';
import { HttpError } from '@integrata/server-kit';
import { db, schema } from '../db/index.js';
import { env } from '../env.js';
import { newToken, sha256 } from '../lib/crypto.js';
import type { User } from '../db/schema.js';

export const COOKIE = 'ia_session';
const LIFETIME_MS = 14 * 24 * 3600_000;
const IDLE_MS = 3 * 24 * 3600_000;

export function readCookie(req: Request, name: string) {
  for (const part of (req.headers.cookie ?? '').split(';')) {
    const i = part.indexOf('=');
    if (i > 0 && part.slice(0, i).trim() === name) return decodeURIComponent(part.slice(i + 1).trim());
  }
  return undefined;
}

const cookieOptions = () => ({ httpOnly: true, sameSite: 'lax' as const, secure: env.production, path: '/' });

export async function createSession(req: Request, res: Response, user: User, opts: { mfaDone: boolean; amr: string[] }) {
  // A new sign-in replaces the session this browser had.
  const old = readCookie(req, COOKIE);
  if (old) await db.delete(schema.sessions).where(eq(schema.sessions.id, sha256(old)));
  const token = newToken();
  await db.insert(schema.sessions).values({
    id: sha256(token), userId: user.id, mfaDone: opts.mfaDone, amr: opts.amr,
    userAgent: (req.get('user-agent') ?? '').slice(0, 300), expiresAt: new Date(Date.now() + LIFETIME_MS),
  });
  res.cookie(COOKIE, token, { ...cookieOptions(), maxAge: LIFETIME_MS });
}

export interface Signed { sessionId: string; user: User; mfaDone: boolean; amr: string[] }

/** The signed-in person for this request, or undefined (expired, idle, revoked or unknown). */
export const loadSession = (req: Request) => sessionFromToken(readCookie(req, COOKIE));

/** The same, from the cookie value (oidc-provider's pages read the cookie themselves). */
export async function sessionFromToken(token: string | undefined): Promise<Signed | undefined> {
  if (!token) return undefined;
  const id = sha256(token);
  const [row] = await db.select().from(schema.sessions).innerJoin(schema.users, eq(schema.users.id, schema.sessions.userId)).where(eq(schema.sessions.id, id));
  if (!row) return undefined;
  const { sessions: s, users: user } = row;
  const now = Date.now();
  const revoked = user.sessionsValidAfter && s.createdAt < user.sessionsValidAfter;
  if (s.expiresAt.getTime() < now || s.lastSeenAt.getTime() + IDLE_MS < now || revoked) {
    await db.delete(schema.sessions).where(eq(schema.sessions.id, id));
    return undefined;
  }
  if (now - s.lastSeenAt.getTime() > 60_000) await db.update(schema.sessions).set({ lastSeenAt: new Date() }).where(eq(schema.sessions.id, id));
  return { sessionId: id, user, mfaDone: s.mfaDone, amr: s.amr };
}

export async function markMfaDone(sessionId: string, amr: string[]) {
  await db.update(schema.sessions).set({ mfaDone: true, amr }).where(eq(schema.sessions.id, sessionId));
}

export async function destroySession(req: Request, res: Response) {
  await endSessionToken(readCookie(req, COOKIE));
  res.clearCookie(COOKIE, cookieOptions());
}

export async function endSessionToken(token: string | undefined) {
  if (token) await db.delete(schema.sessions).where(eq(schema.sessions.id, sha256(token)));
}

export const sessionCookieOptions = cookieOptions;

/** Signs the user out everywhere except (optionally) this session. */
export async function revokeSessions(userId: string, keepSessionId?: string) {
  await db.update(schema.users).set({ sessionsValidAfter: new Date() }).where(eq(schema.users.id, userId));
  if (keepSessionId) await db.update(schema.sessions).set({ createdAt: new Date(Date.now() + 1000) }).where(and(eq(schema.sessions.id, keepSessionId), eq(schema.sessions.userId, userId)));
}

export const purgeExpiredSessions = () => db.delete(schema.sessions).where(lt(schema.sessions.expiresAt, new Date()));

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express { interface Request { signed?: Signed } }
}

/** Needs a full sign-in (two-step done). */
export async function requireUser(req: Request, _res: Response, next: NextFunction) {
  try {
    const s = await loadSession(req);
    if (!s) throw new HttpError(401, 'Please sign in.', undefined, 'SIGNED_OUT');
    if (!s.mfaDone) throw new HttpError(401, 'Finish two-step sign-in first.', undefined, 'MFA_PENDING');
    req.signed = s;
    next();
  } catch (e) { next(e); }
}

/** Password checked; two-step may still be pending (used by the two-step and set-up steps). */
export async function requirePasswordStep(req: Request, _res: Response, next: NextFunction) {
  try {
    const s = await loadSession(req);
    if (!s) throw new HttpError(401, 'Please sign in.', undefined, 'SIGNED_OUT');
    req.signed = s;
    next();
  } catch (e) { next(e); }
}
