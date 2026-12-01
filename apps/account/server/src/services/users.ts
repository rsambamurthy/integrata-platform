/**
 * People: sign-up, sign-in, email confirmation, password reset and two-step sign-in. One account works in every product
 * and every company the person belongs to.
 */
import { and, eq, gt, isNull } from 'drizzle-orm';
import { HttpError, newTotp, verifyTotp } from '@integrata/server-kit';
import { db, schema } from '../db/index.js';
import type { User } from '../db/schema.js';
import { audit } from '../lib/audit.js';
import { newToken, seal, sha256, unseal } from '../lib/crypto.js';
import { link, sendMail } from '../lib/mail.js';
import { assertStrong, checkPassword, hashPassword } from '../lib/password.js';

const MAX_FAILS = 10;
const LOCK_MS = 15 * 60_000;
const VERIFY_TTL = 3 * 24 * 3600_000;
const RESET_TTL = 60 * 60_000;

let dummyHash: Promise<string> | undefined;

export const normEmail = (e: string) => e.trim().toLowerCase();

export async function userByEmail(email: string) {
  const [u] = await db.select().from(schema.users).where(eq(schema.users.email, normEmail(email)));
  return u;
}

export async function userById(id: string) {
  const [u] = await db.select().from(schema.users).where(eq(schema.users.id, id));
  return u;
}

/** Two-step is needed when the person turned it on or any of their companies requires it. */
export async function mfaRequired(user: User) {
  if (user.mfaEnabledAt) return true;
  const rows = await db.select({ r: schema.companies.requireMfa }).from(schema.memberships)
    .innerJoin(schema.companies, eq(schema.companies.id, schema.memberships.companyId)).where(eq(schema.memberships.userId, user.id));
  return rows.some((x) => x.r);
}

/** New company with its first user (the owner). The email address is confirmed by a link. */
export async function signUp(input: { companyName: string; country?: string; name: string; email: string; password: string }) {
  assertStrong(input.password);
  const email = normEmail(input.email);
  if (await userByEmail(email)) throw new HttpError(409, 'There is already an account with this email address. Sign in, or reset your password.', undefined, 'EMAIL_TAKEN');
  const passwordHash = await hashPassword(input.password);
  const { user, company } = await db.transaction(async (tx) => {
    const [company] = await tx.insert(schema.companies).values({ name: input.companyName.trim(), country: input.country?.toUpperCase() ?? null }).returning();
    const [user] = await tx.insert(schema.users).values({ email, name: input.name.trim(), passwordHash }).returning();
    await tx.insert(schema.memberships).values({ companyId: company.id, userId: user.id, role: 'OWNER' });
    return { user, company };
  });
  await audit({ actorId: user.id, userId: user.id, companyId: company.id, action: 'COMPANY_CREATED', detail: { name: company.name } });
  await sendVerification(user);
  return { user, company };
}

/** Checks a password. Ten wrong passwords lock the account for 15 minutes. The answer never says which part was wrong. */
export async function checkLogin(emailIn: string, password: string) {
  const user = await userByEmail(emailIn);
  const wrong = new HttpError(401, 'The email address or password is not right.', undefined, 'BAD_LOGIN');
  // Same work for unknown addresses, so the time taken doesn't tell whether an account exists.
  if (!user) { await checkPassword(password, await (dummyHash ??= hashPassword('not-a-real-password'))); throw wrong; }
  if (user.lockedUntil && user.lockedUntil > new Date()) throw new HttpError(429, 'Too many wrong passwords. Try again in 15 minutes, or reset your password.', undefined, 'LOCKED');
  if (!(await checkPassword(password, user.passwordHash))) {
    const fails = user.failedLogins + 1;
    await db.update(schema.users).set({ failedLogins: fails >= MAX_FAILS ? 0 : fails, lockedUntil: fails >= MAX_FAILS ? new Date(Date.now() + LOCK_MS) : user.lockedUntil })
      .where(eq(schema.users.id, user.id));
    if (fails >= MAX_FAILS) await audit({ userId: user.id, action: 'ACCOUNT_LOCKED' });
    throw wrong;
  }
  if (user.failedLogins || user.lockedUntil) await db.update(schema.users).set({ failedLogins: 0, lockedUntil: null }).where(eq(schema.users.id, user.id));
  return user;
}

async function newEmailToken(userId: string, kind: 'VERIFY' | 'RESET', ttl: number) {
  const token = newToken();
  // Only the latest link of each kind works.
  await db.update(schema.emailTokens).set({ usedAt: new Date() }).where(and(eq(schema.emailTokens.userId, userId), eq(schema.emailTokens.kind, kind), isNull(schema.emailTokens.usedAt)));
  await db.insert(schema.emailTokens).values({ userId, kind, tokenHash: sha256(token), expiresAt: new Date(Date.now() + ttl) });
  return token;
}

async function useEmailToken(token: string, kind: 'VERIFY' | 'RESET') {
  const [row] = await db.update(schema.emailTokens).set({ usedAt: new Date() })
    .where(and(eq(schema.emailTokens.tokenHash, sha256(token)), eq(schema.emailTokens.kind, kind), isNull(schema.emailTokens.usedAt), gt(schema.emailTokens.expiresAt, new Date())))
    .returning();
  if (!row) throw new HttpError(400, 'This link has expired or was already used. Ask for a new one.', undefined, 'LINK_EXPIRED');
  return row.userId;
}

export async function sendVerification(user: User) {
  if (user.emailVerifiedAt) return;
  const token = await newEmailToken(user.id, 'VERIFY', VERIFY_TTL);
  await sendMail({
    to: user.email, subject: 'Confirm your email address for Integrata',
    text: `Hello ${user.name},\n\nConfirm your email address to finish setting up your Integrata account:\n\n${link(`/verify/${token}`)}\n\nThe link works for 3 days. If you didn't sign up, you can ignore this email.\n\nIntegrata`,
  });
}

export async function verifyEmail(token: string) {
  const userId = await useEmailToken(token, 'VERIFY');
  await db.update(schema.users).set({ emailVerifiedAt: new Date(), updatedAt: new Date() }).where(eq(schema.users.id, userId));
  await audit({ actorId: userId, userId, action: 'EMAIL_VERIFIED' });
  return userId;
}

/** Always answers the same way, whether or not the address has an account. */
export async function forgotPassword(email: string) {
  const user = await userByEmail(email);
  if (!user) return;
  const token = await newEmailToken(user.id, 'RESET', RESET_TTL);
  await sendMail({
    to: user.email, subject: 'Reset your Integrata password',
    text: `Hello ${user.name},\n\nUse this link to choose a new password:\n\n${link(`/reset/${token}`)}\n\nThe link works for one hour. If you didn't ask for it, you can ignore this email.\n\nIntegrata`,
  });
}

/** A new password; the link also confirms the email address. Every session is signed out. */
export async function resetPassword(token: string, password: string) {
  assertStrong(password);
  const userId = await useEmailToken(token, 'RESET');
  const [user] = await db.update(schema.users).set({
    passwordHash: await hashPassword(password), failedLogins: 0, lockedUntil: null, sessionsValidAfter: new Date(), updatedAt: new Date(),
  }).where(eq(schema.users.id, userId)).returning();
  if (!user.emailVerifiedAt) await db.update(schema.users).set({ emailVerifiedAt: new Date() }).where(eq(schema.users.id, userId));
  await audit({ actorId: userId, userId, action: 'PASSWORD_RESET' });
  return user;
}

export async function changePassword(user: User, current: string, next: string) {
  if (!(await checkPassword(current, user.passwordHash))) throw new HttpError(400, 'Your current password is not right.', undefined, 'BAD_PASSWORD');
  assertStrong(next);
  await db.update(schema.users).set({ passwordHash: await hashPassword(next), updatedAt: new Date() }).where(eq(schema.users.id, user.id));
  await audit({ actorId: user.id, userId: user.id, action: 'PASSWORD_CHANGED' });
}

export async function updateProfile(user: User, input: { name: string }) {
  await db.update(schema.users).set({ name: input.name.trim(), updatedAt: new Date() }).where(eq(schema.users.id, user.id));
  await audit({ actorId: user.id, userId: user.id, action: 'PROFILE_CHANGED', detail: { name: input.name.trim() } });
}

/* ---------- Two-step sign-in (authenticator app) ---------- */

export async function startMfa(user: User) {
  if (user.mfaEnabledAt) throw new HttpError(409, 'Two-step sign-in is already on.', undefined, 'MFA_ON');
  const t = await newTotp({ issuer: 'Integrata', account: user.email });
  await db.update(schema.users).set({ mfaSecret: seal(t.secret) }).where(eq(schema.users.id, user.id));
  return { qr: t.qrDataUrl, secret: t.secret };
}

const recoveryCode = () => newToken().replace(/[^a-zA-Z0-9]/g, '').slice(0, 10).toLowerCase().replace(/(.{5})/, '$1-');

/** Turns two-step on with the first code; returns ten one-time recovery codes (shown once). */
export async function enableMfa(user: User, code: string) {
  if (user.mfaEnabledAt) throw new HttpError(409, 'Two-step sign-in is already on.', undefined, 'MFA_ON');
  if (!user.mfaSecret || !verifyTotp(unseal(user.mfaSecret), code)) throw new HttpError(400, 'That code is not right. Check the time on your phone and try the newest code.', undefined, 'BAD_CODE');
  const codes = Array.from({ length: 10 }, recoveryCode);
  await db.update(schema.users).set({ mfaEnabledAt: new Date(), recoveryCodes: codes.map(sha256), updatedAt: new Date() }).where(eq(schema.users.id, user.id));
  await audit({ actorId: user.id, userId: user.id, action: 'MFA_ENABLED' });
  return codes;
}

export async function disableMfa(user: User, password: string, code: string) {
  const fresh = (await userById(user.id))!;
  if (await mfaRequired({ ...fresh, mfaEnabledAt: null })) throw new HttpError(400, 'Your company requires two-step sign-in, so it can\'t be turned off.', undefined, 'MFA_REQUIRED');
  if (!(await checkPassword(password, fresh.passwordHash))) throw new HttpError(400, 'Your password is not right.', undefined, 'BAD_PASSWORD');
  if (!(await checkMfaCode(fresh, code))) throw new HttpError(400, 'That code is not right.', undefined, 'BAD_CODE');
  await db.update(schema.users).set({ mfaEnabledAt: null, mfaSecret: null, recoveryCodes: [], updatedAt: new Date() }).where(eq(schema.users.id, user.id));
  await audit({ actorId: user.id, userId: user.id, action: 'MFA_DISABLED' });
}

/** An authenticator code, or a recovery code (used up). Returns how the person proved it, or false. */
export async function checkMfaCode(user: User, code: string): Promise<'otp' | 'recovery' | false> {
  const c = code.trim().toLowerCase();
  if (user.mfaSecret && user.mfaEnabledAt && verifyTotp(unseal(user.mfaSecret), c)) return 'otp';
  const h = sha256(c);
  if (user.recoveryCodes.includes(h)) {
    await db.update(schema.users).set({ recoveryCodes: user.recoveryCodes.filter((x) => x !== h) }).where(eq(schema.users.id, user.id));
    await audit({ actorId: user.id, userId: user.id, action: 'RECOVERY_CODE_USED', detail: { left: user.recoveryCodes.length - 1 } });
    return 'recovery';
  }
  return false;
}

/** For an administrator of the person's company (or the platform): two-step off, so they can set it up again. */
export async function resetMfa(actorId: string, user: User, companyId: string) {
  await db.update(schema.users).set({ mfaEnabledAt: null, mfaSecret: null, recoveryCodes: [], sessionsValidAfter: new Date(), updatedAt: new Date() }).where(eq(schema.users.id, user.id));
  await audit({ actorId, userId: user.id, companyId, action: 'MFA_RESET' });
}
