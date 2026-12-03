/**
 * "Sign in with Integrata" for every product (Integrata Standard §5.1, step 5): the OpenID Connect client side of the
 * Integrata account service (authorization code + PKCE, state and nonce checked, ID token verified).
 *
 *   const integrata = integrataSignIn({ issuer, clientId, clientSecret, redirectUri });
 *   // GET /api/auth/integrata/start
 *   const { url, pending } = await integrata.start({ next: '/staff' });
 *   res.cookie(PENDING_COOKIE, pending, { httpOnly: true, sameSite: 'lax', secure, maxAge: 10 * 60_000, path: '/api/auth/integrata' });
 *   res.redirect(url);
 *   // GET /api/auth/integrata/callback
 *   const who = await integrata.finish(new URL(req.originalUrl, appBaseUrl), req.cookies[PENDING_COOKIE]);
 *   // who.sub links the product's user, who.org links the workspace (company); then the product makes its own session.
 *
 * `pending` is sealed with a key made from the client secret, so the browser can't read or change it.
 */
import crypto from 'node:crypto';
import * as oidc from 'openid-client';

export const PENDING_COOKIE = 'ig_signin';

export interface IntegrataSignInOptions {
  /** The account service, e.g. https://account.integratatech.ai */
  issuer: string;
  clientId: string;
  clientSecret: string;
  /** The product's callback address, registered with the account service. */
  redirectUri: string;
  /** Where the account service sends people after signing out of Integrata from the product. */
  postLogoutRedirectUri?: string;
  /** Only for local development and tests (http:// issuer). */
  allowInsecure?: boolean;
}

/** Who signed in, and for which company (the workspace link). */
export interface IntegrataIdentity {
  sub: string;
  email: string;
  emailVerified: boolean;
  name: string;
  /** The company chosen for this product (absent when the person has no company). */
  org?: { id: string; name: string; role: 'OWNER' | 'ADMIN' | 'MEMBER' };
  /** How the person signed in: pwd, otp (authenticator), mfa (recovery code). */
  amr: string[];
  /** Keep it to sign out of Integrata later (logoutUrl). */
  idToken: string;
}

interface Pending { v: string; s: string; n: string; next?: string; exp: number }

export class IntegrataSignInError extends Error {
  constructor(message: string, public code = 'INTEGRATA_SIGN_IN', public status = 401) { super(message); }
}

export function integrataSignIn(opts: IntegrataSignInOptions) {
  const key = crypto.createHash('sha256').update(`integrata-sign-in:${opts.clientSecret}`).digest();
  let config: Promise<oidc.Configuration> | undefined;

  const configuration = () => (config ??= oidc.discovery(new URL(opts.issuer), opts.clientId, { redirect_uris: [opts.redirectUri] }, oidc.ClientSecretBasic(opts.clientSecret),
    opts.allowInsecure ? { execute: [oidc.allowInsecureRequests] } : undefined).catch((e) => { config = undefined; throw e; }));

  function seal(p: Pending) {
    const iv = crypto.randomBytes(12);
    const c = crypto.createCipheriv('aes-256-gcm', key, iv);
    const data = Buffer.concat([c.update(JSON.stringify(p), 'utf8'), c.final()]);
    return [iv, c.getAuthTag(), data].map((b) => b.toString('base64url')).join('.');
  }

  function unseal(raw: string | undefined): Pending {
    try {
      const [iv, tag, data] = String(raw).split('.').map((s) => Buffer.from(s, 'base64url'));
      const d = crypto.createDecipheriv('aes-256-gcm', key, iv);
      d.setAuthTag(tag);
      const p = JSON.parse(Buffer.concat([d.update(data), d.final()]).toString('utf8')) as Pending;
      if (p.exp < Date.now()) throw new Error('expired');
      return p;
    } catch {
      throw new IntegrataSignInError('Your sign-in took too long or was started in another browser. Please try again.', 'SIGN_IN_EXPIRED');
    }
  }

  return {
    /**
     * The address to send the browser to, and the sealed `pending` value to keep in a short-lived cookie.
     * `switchCompany` asks the person to choose the company again; `loginHint` fills in the email address.
     */
    async start(o: { next?: string; switchCompany?: boolean; loginHint?: string } = {}) {
      const c = await configuration();
      const v = oidc.randomPKCECodeVerifier();
      const s = oidc.randomState();
      const n = oidc.randomNonce();
      const params: Record<string, string> = {
        redirect_uri: opts.redirectUri, scope: 'openid email profile org', state: s, nonce: n,
        code_challenge: await oidc.calculatePKCECodeChallenge(v), code_challenge_method: 'S256',
      };
      if (o.switchCompany) params.prompt = 'consent';
      if (o.loginHint) params.login_hint = o.loginHint;
      return { url: oidc.buildAuthorizationUrl(c, params).href, pending: seal({ v, s, n, next: o.next, exp: Date.now() + 10 * 60_000 }) };
    },

    /** Checks the answer (state, nonce, PKCE, ID token) and says who signed in. `next` is what start() was given. */
    async finish(callbackUrl: URL, pending: string | undefined): Promise<IntegrataIdentity & { next?: string }> {
      const p = unseal(pending);
      const c = await configuration();
      if (callbackUrl.searchParams.get('error') === 'access_denied') throw new IntegrataSignInError('Sign-in was cancelled.', 'SIGN_IN_CANCELLED');
      let tokens: Awaited<ReturnType<typeof oidc.authorizationCodeGrant>>;
      try {
        tokens = await oidc.authorizationCodeGrant(c, callbackUrl, { pkceCodeVerifier: p.v, expectedState: p.s, expectedNonce: p.n, idTokenExpected: true });
      } catch (e) {
        throw new IntegrataSignInError(`Integrata could not confirm who you are (${(e as Error).message}). Please try again.`);
      }
      const cl = tokens.claims()!;
      const org = typeof cl.org === 'string' ? { id: cl.org, name: String(cl.org_name ?? ''), role: String(cl.org_role ?? 'MEMBER') as 'OWNER' | 'ADMIN' | 'MEMBER' } : undefined;
      return {
        sub: String(cl.sub), email: String(cl.email ?? '').toLowerCase(), emailVerified: cl.email_verified === true, name: String(cl.name ?? ''),
        org, amr: Array.isArray(cl.amr) ? cl.amr.map(String) : [], idToken: tokens.id_token!, next: p.next,
      };
    },

    /** Signing out of the product can also sign the person out of Integrata (and so every other product). */
    async logoutUrl(o: { idToken?: string } = {}) {
      const c = await configuration();
      const params: Record<string, string> = { client_id: opts.clientId };
      if (o.idToken) params.id_token_hint = o.idToken;
      if (opts.postLogoutRedirectUri) params.post_logout_redirect_uri = opts.postLogoutRedirectUri;
      return oidc.buildEndSessionUrl(c, params).href;
    },
  };
}

export type IntegrataSignIn = ReturnType<typeof integrataSignIn>;

/* ---------- The product's side: which workspace and which user (same rules in every product) ---------- */

const TWO_STEP = new Set(['otp', 'mfa']);
/** Did the person use two-step sign-in at Integrata (authenticator or recovery code)? */
export const usedTwoStep = (who: Pick<IntegrataIdentity, 'amr'>) => who.amr.some((a) => TWO_STEP.has(a));

/**
 * Linking a workspace to the company the administrator signed in with: only owners and administrators of the Integrata
 * company may. Returns the company. The product checks that no other workspace has it and stores `org.id`.
 */
export function companyToLink(who: IntegrataIdentity) {
  if (!who.org) throw new IntegrataSignInError('Your Integrata account is not part of a company.', 'NO_COMPANY', 400);
  if (who.org.role === 'MEMBER') throw new IntegrataSignInError(`Only an owner or administrator of ${who.org.name} on Integrata can link it.`, 'FORBIDDEN', 403);
  return who.org;
}

/**
 * Finds the workspace and the user for someone who signed in with Integrata. People are matched by their Integrata
 * account (`sub`) once linked, else the first time by their confirmed email address (never taking over a user already
 * linked to another account). Nobody is created: people are still added to the workspace by its administrators.
 * A workspace that requires two-step sign-in accepts only sign-ins done with two-step at Integrata.
 */
export async function matchIntegrataUser<W, U>(who: IntegrataIdentity, p: {
  /** The product's name, for messages ("isn't linked to a VendorGate workspace"). */
  product: string;
  workspaceFor: (orgId: string) => Promise<W | undefined>;
  userBySub: (w: W, sub: string) => Promise<U | undefined>;
  userByEmail: (w: W, email: string) => Promise<U | undefined>;
  subOf: (u: U) => string | null | undefined;
  /** Store `sub` on the user (first sign-in). */
  link: (w: W, u: U, sub: string) => Promise<void>;
  disabled: (u: U) => boolean;
  requiresTwoStep: (w: W) => boolean | Promise<boolean>;
  /** Called with the reason when the sign-in is refused after the workspace is known (for the audit log). */
  refused?: (w: W, reason: 'no user' | 'disabled' | 'two-step') => Promise<void>;
}): Promise<{ workspace: W; user: U }> {
  if (!who.org) throw new IntegrataSignInError('Your Integrata account is not part of a company yet.', 'NO_COMPANY', 403);
  const workspace = await p.workspaceFor(who.org.id);
  if (!workspace) throw new IntegrataSignInError(`${who.org.name} isn’t linked to a ${p.product} workspace yet. An administrator links it under Administration → Sign-in.`, 'NOT_LINKED', 403);
  let user = await p.userBySub(workspace, who.sub);
  if (!user && who.emailVerified) {
    const byEmail = await p.userByEmail(workspace, who.email);
    const sub = byEmail && p.subOf(byEmail);
    if (byEmail && (!sub || sub === who.sub)) { user = byEmail; if (!sub) await p.link(workspace, byEmail, who.sub); }
  }
  if (!user) {
    await p.refused?.(workspace, 'no user');
    throw new IntegrataSignInError(`${who.email} doesn’t have access to this workspace yet. Ask your administrator to add you.`, 'NO_USER', 403);
  }
  if (p.disabled(user)) {
    await p.refused?.(workspace, 'disabled');
    throw new IntegrataSignInError('Your access has been switched off. Ask your administrator.', 'DISABLED', 403);
  }
  if ((await p.requiresTwoStep(workspace)) && !usedTwoStep(who)) {
    await p.refused?.(workspace, 'two-step');
    throw new IntegrataSignInError('This workspace requires two-step sign-in. Turn it on in your Integrata account (My account → Two-factor authentication), then sign in again.', 'NEEDS_MFA', 403);
  }
  return { workspace, user };
}
