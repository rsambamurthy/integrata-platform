/**
 * The OpenID Connect provider (oidc-provider). Products are confidential clients using the authorization code flow with
 * PKCE. Tokens carry who the person is (sub, email, name) and the company they chose for this product (org, org_name,
 * org_role). Signing in to a product needs a full sign-in on the account site (password, then two-step when needed).
 */
import Provider, { interactionPolicy, type Configuration, type KoaContextWithOIDC } from 'oidc-provider';
import { and, eq } from 'drizzle-orm';
import { logger } from '@integrata/server-kit';
import { db, schema } from '../db/index.js';
import { env } from '../env.js';
import { cookieKeys } from '../lib/crypto.js';
import { COOKIE, endSessionToken, sessionFromToken } from '../services/sessions.js';
import { PgAdapter } from './adapter.js';
import { signingKeys } from './keys.js';
import { esc, page } from './pages.js';
import { SCOPES, grantFor } from './grants.js';
import { companiesOf } from '../services/companies.js';

export { SCOPES };


/** The company chosen for a grant, while the person is still in it. */
export async function grantCompany(grantId: string | undefined) {
  if (!grantId) return undefined;
  const [row] = await db.select({ id: schema.companies.id, name: schema.companies.name, role: schema.memberships.role, userId: schema.grantCompanies.userId })
    .from(schema.grantCompanies)
    .innerJoin(schema.companies, eq(schema.companies.id, schema.grantCompanies.companyId))
    .innerJoin(schema.memberships, and(eq(schema.memberships.companyId, schema.grantCompanies.companyId), eq(schema.memberships.userId, schema.grantCompanies.userId)))
    .where(eq(schema.grantCompanies.grantId, grantId));
  return row;
}

const findAccount: Configuration['findAccount'] = async (_ctx, sub, token) => {
  const [user] = await db.select().from(schema.users).where(eq(schema.users.id, sub));
  if (!user) return undefined;
  const grantId = (token as { grantId?: string } | undefined)?.grantId;
  return {
    accountId: user.id,
    async claims() {
      const company = await grantCompany(grantId);
      return {
        sub: user.id, email: user.email, email_verified: !!user.emailVerifiedAt, name: user.name,
        ...(company && company.userId === user.id ? { org: company.id, org_name: company.name, org_role: company.role } : {}),
      };
    },
  };
};

/** The account site's own session must still be there, for the same person (signing out there signs out here too). */
const accountSessionCheck = new interactionPolicy.Check('account_session', 'the Integrata sign-in ended', async (ctx) => {
  const s = await sessionFromToken(ctx.cookies.get(COOKIE, { signed: false }) ?? undefined);
  if (!s || !s.mfaDone) return interactionPolicy.Check.REQUEST_PROMPT;
  return s.user.id === ctx.oidc.session?.accountId ? interactionPolicy.Check.NO_NEED_TO_PROMPT : interactionPolicy.Check.REQUEST_PROMPT;
});

function policy() {
  const p = interactionPolicy.base();
  p.get('login')!.checks.add(accountSessionCheck);
  return p;
}

/**
 * First-party products: no consent screen. The "consent" step is where the person picks the company; with only one
 * company there is nothing to ask, so the grant is made here (signing in to a second product needs no questions).
 */
const loadExistingGrant: Configuration['loadExistingGrant'] = async (ctx) => {
  const accountId = ctx.oidc.session!.accountId!;
  const clientId = ctx.oidc.client!.clientId;
  const grantId = ctx.oidc.result?.consent?.grantId || ctx.oidc.session!.grantIdFor(clientId);
  if (grantId) {
    const company = await grantCompany(grantId);
    if (company && company.userId === accountId) return ctx.oidc.provider.Grant.find(grantId);
  }
  // No grant yet, or the person left that company.
  const companies = await companiesOf(accountId);
  if (companies.length !== 1) return undefined;
  const id = await grantFor(ctx.oidc.provider, { grantId, clientId, userId: accountId, scope: ctx.oidc.params?.scope }, companies[0].id);
  return ctx.oidc.provider.Grant.find(id);
};

export async function createProvider() {
  const config: Configuration = {
    adapter: PgAdapter as unknown as Configuration['adapter'],
    clients: env.clients.map((c) => ({
      client_id: c.id, client_secret: c.secret, client_name: c.name, redirect_uris: c.redirectUris,
      post_logout_redirect_uris: c.postLogoutRedirectUris, grant_types: ['authorization_code'], response_types: ['code'],
      token_endpoint_auth_method: 'client_secret_basic',
    })),
    jwks: await signingKeys() as Configuration['jwks'],
    cookies: {
      keys: cookieKeys(),
      long: { signed: true, httpOnly: true, sameSite: 'lax', secure: env.production },
      short: { signed: true, httpOnly: true, sameSite: 'lax', secure: env.production },
    },
    scopes: [...SCOPES],
    claims: { openid: ['sub', 'amr', 'auth_time'], email: ['email', 'email_verified'], profile: ['name'], org: ['org', 'org_name', 'org_role'] },
    // Products read everything from the ID token; no extra userinfo call needed.
    conformIdTokenClaims: false,
    pkce: { required: () => true },
    responseTypes: ['code'],
    features: {
      devInteractions: { enabled: false },
      revocation: { enabled: true },
      rpInitiatedLogout: {
        enabled: true,
        logoutSource: async (ctx, form) => {
          // The product asked to sign out: confirm with one click (the page presses "Yes" itself; see web/public/signout.js).
          ctx.body = page('Signing you out', `<p class="muted">Signing you out of Integrata…</p>${form}
            <div class="btn-row"><button class="btn btn-primary" autofocus type="submit" form="op.logoutForm" value="yes" name="logout">Sign out</button>
            <button class="btn btn-secondary" type="submit" form="op.logoutForm">Stay signed in</button></div>`, '/signout.js');
        },
        postLogoutSuccessSource: async (ctx) => { ctx.redirect('/signin?signedOut=1'); },
      },
    },
    interactions: { url: (_ctx, interaction) => `/interaction/${interaction.uid}`, policy: policy() },
    routes: {
      authorization: '/oidc/auth', token: '/oidc/token', userinfo: '/oidc/me', jwks: '/oidc/jwks',
      end_session: '/oidc/session/end', revocation: '/oidc/token/revocation',
    },
    findAccount,
    loadExistingGrant,
    ttl: {
      AccessToken: 600, AuthorizationCode: 60, IdToken: 600, Interaction: 3600, Grant: 14 * 24 * 3600,
      Session: 14 * 24 * 3600,
    },
    renderError: async (ctx, out) => {
      ctx.type = 'html';
      ctx.body = page('Sign-in could not continue', `<p>${esc(out.error_description ?? out.error)}</p><p class="muted small">Go back to the product and sign in again.</p>`);
    },
  };
  const provider = new Provider(env.baseUrl, config);
  provider.proxy = true;
  // Signing out from a product also ends the account site's session.
  provider.on('end_session.success', (ctx: KoaContextWithOIDC) => {
    endSessionToken(ctx.cookies.get(COOKIE, { signed: false }) ?? undefined).catch((err) => logger.error({ err }, 'ending account session'));
    ctx.cookies.set(COOKIE, null, { path: '/', signed: false });
  });
  provider.on('server_error', (_ctx: unknown, err: Error) => logger.error({ err }, 'oidc server error'));
  return provider;
}
