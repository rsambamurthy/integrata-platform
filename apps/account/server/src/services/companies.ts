/**
 * Companies and their people. A company is the customer across every product (one account, one invoice); owners and
 * administrators invite people, change roles and can require two-step sign-in.
 */
import { and, asc, count, eq, gt, isNull } from 'drizzle-orm';
import { HttpError } from '@integrata/server-kit';
import { db, schema } from '../db/index.js';
import type { CompanyRole, User } from '../db/schema.js';
import { audit } from '../lib/audit.js';
import { newToken, sha256 } from '../lib/crypto.js';
import { link, sendMail } from '../lib/mail.js';
import { assertStrong, hashPassword } from '../lib/password.js';
import { normEmail, userByEmail } from './users.js';
import { env } from '../env.js';

const INVITE_TTL = 7 * 24 * 3600_000;

export async function companiesOf(userId: string) {
  return db.select({ id: schema.companies.id, name: schema.companies.name, country: schema.companies.country, requireMfa: schema.companies.requireMfa, role: schema.memberships.role })
    .from(schema.memberships).innerJoin(schema.companies, eq(schema.companies.id, schema.memberships.companyId))
    .where(eq(schema.memberships.userId, userId)).orderBy(asc(schema.companies.name));
}

/** The person's role in the company; 404 when they are not in it (no hint that it exists). */
export async function roleIn(userId: string, companyId: string): Promise<CompanyRole> {
  const [m] = await db.select().from(schema.memberships).where(and(eq(schema.memberships.userId, userId), eq(schema.memberships.companyId, companyId)));
  if (!m) throw new HttpError(404, 'Company not found.', undefined, 'NOT_FOUND');
  return m.role;
}

export async function assertAdmin(userId: string, companyId: string) {
  const role = await roleIn(userId, companyId);
  if (role === 'MEMBER') throw new HttpError(403, 'Only the company\'s owners and administrators can do this.', undefined, 'FORBIDDEN');
  return role;
}

/** Another company for someone who already has an account (e.g. a group with several legal entities). */
export async function createCompany(user: User, input: { name: string; country?: string }) {
  const company = await db.transaction(async (tx) => {
    const [c] = await tx.insert(schema.companies).values({ name: input.name.trim(), country: input.country?.toUpperCase() ?? null }).returning();
    await tx.insert(schema.memberships).values({ companyId: c.id, userId: user.id, role: 'OWNER' });
    return c;
  });
  await audit({ actorId: user.id, companyId: company.id, action: 'COMPANY_CREATED', detail: { name: company.name } });
  return company;
}

export async function updateCompany(actor: User, companyId: string, input: { name?: string; country?: string | null; requireMfa?: boolean }) {
  await assertAdmin(actor.id, companyId);
  const set: Partial<typeof schema.companies.$inferInsert> = {};
  if (input.name !== undefined) set.name = input.name.trim();
  if (input.country !== undefined) set.country = input.country ? input.country.toUpperCase() : null;
  if (input.requireMfa !== undefined) set.requireMfa = input.requireMfa;
  if (!Object.keys(set).length) return;
  await db.update(schema.companies).set(set).where(eq(schema.companies.id, companyId));
  await audit({ actorId: actor.id, companyId, action: 'COMPANY_CHANGED', detail: set });
}

export async function companyView(actor: User, companyId: string) {
  const role = await roleIn(actor.id, companyId);
  const [c] = await db.select().from(schema.companies).where(eq(schema.companies.id, companyId));
  const products = await db.select({ id: schema.companyProducts.clientId, firstAt: schema.companyProducts.firstAt, lastAt: schema.companyProducts.lastAt })
    .from(schema.companyProducts).where(eq(schema.companyProducts.companyId, companyId));
  const names = new Map(env.clients.map((x) => [x.id, x.name]));
  return { id: c.id, name: c.name, country: c.country, requireMfa: c.requireMfa, role, products: products.map((p) => ({ ...p, name: names.get(p.id) ?? p.id })) };
}

export async function members(actor: User, companyId: string) {
  await roleIn(actor.id, companyId);
  const people = await db.select({ id: schema.users.id, name: schema.users.name, email: schema.users.email, role: schema.memberships.role, mfa: schema.users.mfaEnabledAt, verified: schema.users.emailVerifiedAt, since: schema.memberships.createdAt })
    .from(schema.memberships).innerJoin(schema.users, eq(schema.users.id, schema.memberships.userId))
    .where(eq(schema.memberships.companyId, companyId)).orderBy(asc(schema.users.name));
  const pending = await db.select({ id: schema.invites.id, email: schema.invites.email, role: schema.invites.role, expiresAt: schema.invites.expiresAt })
    .from(schema.invites).where(and(eq(schema.invites.companyId, companyId), isNull(schema.invites.acceptedAt), gt(schema.invites.expiresAt, new Date())));
  return { people: people.map((p) => ({ ...p, mfa: !!p.mfa, verified: !!p.verified })), invites: pending };
}

/** Invites someone by email. Only owners can make owners. */
export async function invite(actor: User, companyId: string, input: { email: string; role: CompanyRole }) {
  const myRole = await assertAdmin(actor.id, companyId);
  if (input.role === 'OWNER' && myRole !== 'OWNER') throw new HttpError(403, 'Only owners can invite another owner.', undefined, 'FORBIDDEN');
  const email = normEmail(input.email);
  const existing = await userByEmail(email);
  if (existing) {
    const [m] = await db.select().from(schema.memberships).where(and(eq(schema.memberships.userId, existing.id), eq(schema.memberships.companyId, companyId)));
    if (m) throw new HttpError(409, 'This person is already in the company.', undefined, 'ALREADY_MEMBER');
  }
  const token = newToken();
  // A new invitation to the same address replaces the old one.
  await db.delete(schema.invites).where(and(eq(schema.invites.companyId, companyId), eq(schema.invites.email, email), isNull(schema.invites.acceptedAt)));
  const [row] = await db.insert(schema.invites).values({ companyId, email, role: input.role, tokenHash: sha256(token), invitedById: actor.id, expiresAt: new Date(Date.now() + INVITE_TTL) }).returning();
  const [c] = await db.select().from(schema.companies).where(eq(schema.companies.id, companyId));
  await sendMail({
    to: email, subject: `${actor.name} invited you to ${c.name} on Integrata`,
    text: `Hello,\n\n${actor.name} invited you to join ${c.name} on Integrata. One Integrata account signs you in to every Integrata product your company uses.\n\nAccept the invitation:\n\n${link(`/invite/${token}`)}\n\nThe link works for 7 days.\n\nIntegrata`,
  });
  await audit({ actorId: actor.id, companyId, action: 'MEMBER_INVITED', detail: { email, role: input.role } });
  return { id: row.id };
}

export async function cancelInvite(actor: User, companyId: string, inviteId: string) {
  await assertAdmin(actor.id, companyId);
  const r = await db.delete(schema.invites).where(and(eq(schema.invites.id, inviteId), eq(schema.invites.companyId, companyId), isNull(schema.invites.acceptedAt))).returning();
  if (!r.length) throw new HttpError(404, 'Invitation not found.', undefined, 'NOT_FOUND');
  await audit({ actorId: actor.id, companyId, action: 'INVITE_CANCELLED', detail: { email: r[0].email } });
}

async function openInvite(token: string) {
  const [row] = await db.select({ invite: schema.invites, company: schema.companies }).from(schema.invites)
    .innerJoin(schema.companies, eq(schema.companies.id, schema.invites.companyId))
    .where(and(eq(schema.invites.tokenHash, sha256(token)), isNull(schema.invites.acceptedAt), gt(schema.invites.expiresAt, new Date())));
  if (!row) throw new HttpError(400, 'This invitation has expired or was already used. Ask for a new one.', undefined, 'LINK_EXPIRED');
  return row;
}

/** What the invitation page shows. */
export async function inviteInfo(token: string) {
  const { invite: i, company } = await openInvite(token);
  return { company: company.name, email: i.email, role: i.role, hasAccount: !!(await userByEmail(i.email)) };
}

/**
 * Accepts an invitation. Someone signed in with the invited address joins at once; a new person sets their name and
 * password here (the link proves the address).
 */
export async function acceptInvite(token: string, signedIn: User | undefined, newUser?: { name: string; password: string }) {
  const { invite: i, company } = await openInvite(token);
  let user = signedIn;
  if (user && user.email !== i.email) throw new HttpError(403, `This invitation is for ${i.email}. Sign out and sign in with that address.`, undefined, 'WRONG_ACCOUNT');
  if (!user) {
    if (await userByEmail(i.email)) throw new HttpError(401, 'Sign in to accept this invitation.', undefined, 'SIGNED_OUT');
    if (!newUser) throw new HttpError(400, 'Enter your name and a password.', undefined, 'INVALID_INPUT');
    assertStrong(newUser.password);
    [user] = await db.insert(schema.users).values({ email: i.email, name: newUser.name.trim(), passwordHash: await hashPassword(newUser.password), emailVerifiedAt: new Date() }).returning();
  } else if (!user.emailVerifiedAt) {
    await db.update(schema.users).set({ emailVerifiedAt: new Date() }).where(eq(schema.users.id, user.id));
  }
  await db.transaction(async (tx) => {
    await tx.insert(schema.memberships).values({ companyId: company.id, userId: user!.id, role: i.role }).onConflictDoNothing();
    await tx.update(schema.invites).set({ acceptedAt: new Date() }).where(eq(schema.invites.id, i.id));
  });
  await audit({ actorId: user.id, userId: user.id, companyId: company.id, action: 'MEMBER_JOINED', detail: { role: i.role } });
  return { user, companyId: company.id };
}

async function owners(companyId: string) {
  const [r] = await db.select({ n: count() }).from(schema.memberships).where(and(eq(schema.memberships.companyId, companyId), eq(schema.memberships.role, 'OWNER')));
  return r.n;
}

export async function changeRole(actor: User, companyId: string, userId: string, role: CompanyRole) {
  const myRole = await assertAdmin(actor.id, companyId);
  const theirRole = await roleIn(userId, companyId);
  if ((role === 'OWNER' || theirRole === 'OWNER') && myRole !== 'OWNER') throw new HttpError(403, 'Only owners can change an owner or make someone an owner.', undefined, 'FORBIDDEN');
  if (theirRole === 'OWNER' && role !== 'OWNER' && (await owners(companyId)) <= 1) throw new HttpError(400, 'A company needs at least one owner.', undefined, 'LAST_OWNER');
  await db.update(schema.memberships).set({ role }).where(and(eq(schema.memberships.companyId, companyId), eq(schema.memberships.userId, userId)));
  await audit({ actorId: actor.id, userId, companyId, action: 'MEMBER_ROLE_CHANGED', detail: { from: theirRole, to: role } });
}

/** Removes someone from the company (or the person leaves, when userId is their own). */
export async function removeMember(actor: User, companyId: string, userId: string) {
  const self = actor.id === userId;
  const myRole = self ? await roleIn(actor.id, companyId) : await assertAdmin(actor.id, companyId);
  const theirRole = await roleIn(userId, companyId);
  if (!self && theirRole === 'OWNER' && myRole !== 'OWNER') throw new HttpError(403, 'Only owners can remove an owner.', undefined, 'FORBIDDEN');
  if (theirRole === 'OWNER' && (await owners(companyId)) <= 1) throw new HttpError(400, 'A company needs at least one owner. Make someone else an owner first.', undefined, 'LAST_OWNER');
  await db.delete(schema.memberships).where(and(eq(schema.memberships.companyId, companyId), eq(schema.memberships.userId, userId)));
  // Product sign-ins made for this company stop being renewed.
  await db.delete(schema.grantCompanies).where(and(eq(schema.grantCompanies.companyId, companyId), eq(schema.grantCompanies.userId, userId)));
  await audit({ actorId: actor.id, userId, companyId, action: self ? 'MEMBER_LEFT' : 'MEMBER_REMOVED' });
}

/** Called each time someone signs in to a product for the company. */
export async function recordProductUse(companyId: string, clientId: string) {
  await db.insert(schema.companyProducts).values({ companyId, clientId })
    .onConflictDoUpdate({ target: [schema.companyProducts.companyId, schema.companyProducts.clientId], set: { lastAt: new Date() } });
}
