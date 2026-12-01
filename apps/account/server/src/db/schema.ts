/**
 * The account service's tables. A company is the customer; users belong to one or more companies (memberships) and sign in
 * to every product with one account. Products link their workspace to a company and their user to an account (`sub`).
 */
import { sql } from 'drizzle-orm';
import { boolean, index, integer, jsonb, pgTable, primaryKey, text, timestamp, uniqueIndex, uuid } from 'drizzle-orm/pg-core';

const created = () => timestamp('created_at', { withTimezone: true }).notNull().defaultNow();
const ts = (name: string) => timestamp(name, { withTimezone: true });

export const COMPANY_ROLES = ['OWNER', 'ADMIN', 'MEMBER'] as const;
export type CompanyRole = (typeof COMPANY_ROLES)[number];

export const companies = pgTable('companies', {
  id: uuid('id').primaryKey().defaultRandom(),
  name: text('name').notNull(),
  /** ISO 3166 two-letter country code. */
  country: text('country'),
  /** Everyone in the company must use two-step sign-in. */
  requireMfa: boolean('require_mfa').notNull().default(false),
  createdAt: created(),
});

export const users = pgTable('users', {
  id: uuid('id').primaryKey().defaultRandom(),
  /** Stored lower case. */
  email: text('email').notNull(),
  name: text('name').notNull(),
  passwordHash: text('password_hash'),
  emailVerifiedAt: ts('email_verified_at'),
  /** Authenticator secret, sealed with ACCOUNT_SECRET. Set during set-up; two-step is on once mfaEnabledAt is set. */
  mfaSecret: text('mfa_secret'),
  mfaEnabledAt: ts('mfa_enabled_at'),
  /** SHA-256 of the unused recovery codes. */
  recoveryCodes: jsonb('recovery_codes').$type<string[]>().notNull().default(sql`'[]'::jsonb`),
  failedLogins: integer('failed_logins').notNull().default(0),
  lockedUntil: ts('locked_until'),
  /** Bumped when the password changes or the user signs out everywhere: older sessions stop working. */
  sessionsValidAfter: ts('sessions_valid_after'),
  createdAt: created(),
  updatedAt: ts('updated_at').notNull().defaultNow(),
}, (t) => [uniqueIndex('users_email_unique').on(t.email)]);

export const memberships = pgTable('memberships', {
  companyId: uuid('company_id').notNull().references(() => companies.id, { onDelete: 'cascade' }),
  userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  role: text('role').$type<CompanyRole>().notNull().default('MEMBER'),
  createdAt: created(),
}, (t) => [primaryKey({ columns: [t.companyId, t.userId] }), index('memberships_user').on(t.userId)]);

export const invites = pgTable('invites', {
  id: uuid('id').primaryKey().defaultRandom(),
  companyId: uuid('company_id').notNull().references(() => companies.id, { onDelete: 'cascade' }),
  email: text('email').notNull(),
  role: text('role').$type<CompanyRole>().notNull().default('MEMBER'),
  tokenHash: text('token_hash').notNull(),
  invitedById: uuid('invited_by_id').references(() => users.id, { onDelete: 'set null' }),
  expiresAt: ts('expires_at').notNull(),
  acceptedAt: ts('accepted_at'),
  createdAt: created(),
}, (t) => [uniqueIndex('invites_token').on(t.tokenHash), index('invites_company').on(t.companyId)]);

/** One-time links sent by email: VERIFY (email address) and RESET (password). Stored as SHA-256. */
export const emailTokens = pgTable('email_tokens', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  kind: text('kind').$type<'VERIFY' | 'RESET'>().notNull(),
  tokenHash: text('token_hash').notNull(),
  expiresAt: ts('expires_at').notNull(),
  usedAt: ts('used_at'),
  createdAt: created(),
}, (t) => [uniqueIndex('email_tokens_hash').on(t.tokenHash), index('email_tokens_user').on(t.userId)]);

/** Sign-in sessions on the account site (cookie holds a random id; the table holds its SHA-256). */
export const sessions = pgTable('sessions', {
  id: text('id').primaryKey(),
  userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  /** Password checked; two-step still to do when the user has it (or must set it up). */
  mfaDone: boolean('mfa_done').notNull().default(false),
  amr: jsonb('amr').$type<string[]>().notNull().default(sql`'[]'::jsonb`),
  userAgent: text('user_agent'),
  createdAt: created(),
  lastSeenAt: ts('last_seen_at').notNull().defaultNow(),
  expiresAt: ts('expires_at').notNull(),
}, (t) => [index('sessions_user').on(t.userId), index('sessions_expires').on(t.expiresAt)]);

/** oidc-provider's records (sessions, interactions, codes, tokens, grants), safe with several replicas. */
export const oidcPayloads = pgTable('oidc_payloads', {
  id: text('id').notNull(),
  kind: text('kind').notNull(),
  payload: jsonb('payload').$type<Record<string, unknown>>().notNull(),
  grantId: text('grant_id'),
  userCode: text('user_code'),
  uid: text('uid'),
  expiresAt: ts('expires_at'),
  consumedAt: ts('consumed_at'),
}, (t) => [
  primaryKey({ columns: [t.kind, t.id] }),
  index('oidc_payloads_grant').on(t.grantId),
  index('oidc_payloads_uid').on(t.uid),
  index('oidc_payloads_expires').on(t.expiresAt),
]);

/** The token signing keys (JWKS), sealed with ACCOUNT_SECRET. One row, made on first start. */
export const signingKeys = pgTable('signing_keys', {
  id: text('id').primaryKey(),
  sealed: text('sealed').notNull(),
  createdAt: created(),
});

/** The company a person chose when signing in to a product (one per OpenID Connect grant). */
export const grantCompanies = pgTable('grant_companies', {
  grantId: text('grant_id').primaryKey(),
  companyId: uuid('company_id').notNull().references(() => companies.id, { onDelete: 'cascade' }),
  userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  createdAt: created(),
});

/** Which products a company uses (first and last sign-in). Shared billing (step 5, phase 2) builds on this. */
export const companyProducts = pgTable('company_products', {
  companyId: uuid('company_id').notNull().references(() => companies.id, { onDelete: 'cascade' }),
  clientId: text('client_id').notNull(),
  firstAt: ts('first_at').notNull().defaultNow(),
  lastAt: ts('last_at').notNull().defaultNow(),
}, (t) => [primaryKey({ columns: [t.companyId, t.clientId] })]);

export const auditLog = pgTable('audit_log', {
  id: uuid('id').primaryKey().defaultRandom(),
  at: created(),
  actorId: uuid('actor_id'),
  companyId: uuid('company_id'),
  userId: uuid('user_id'),
  action: text('action').notNull(),
  detail: jsonb('detail').$type<Record<string, unknown>>(),
}, (t) => [index('audit_company').on(t.companyId, t.at), index('audit_user').on(t.userId, t.at)]);

export type User = typeof users.$inferSelect;
export type Company = typeof companies.$inferSelect;
