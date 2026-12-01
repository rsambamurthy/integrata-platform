/**
 * The product sign-in steps (oidc-provider "interactions"), answered as JSON for the sign-in screens. The interaction
 * cookie is scoped to /interaction/<uid>, so these routes live under that path. Step 1 (login) uses the account site's
 * session — the screens sign in through /api/auth first — and step 2 (consent) is choosing the company.
 */
import { Router, type Request, type Response } from 'express';
import type Provider from 'oidc-provider';
import { HttpError, ah, z, validate } from '@integrata/server-kit';
import { env } from '../env.js';
import { companiesOf, roleIn } from '../services/companies.js';
import { loadSession } from '../services/sessions.js';
import { grantFor } from '../oidc/grants.js';

type Details = Awaited<ReturnType<Provider['interactionDetails']>>;

export function interactionRoutes(provider: Provider) {
  const r = Router({ mergeParams: true });

  async function details(req: Request, res: Response): Promise<Details> {
    try {
      const d = await provider.interactionDetails(req, res);
      if (d.uid !== req.params.uid) throw new Error('uid');
      return d;
    } catch {
      throw new HttpError(400, 'This sign-in has expired. Go back to the product and sign in again.', undefined, 'INTERACTION_EXPIRED');
    }
  }

  const clientOf = (d: Details) => {
    const c = env.clients.find((x) => x.id === d.params.client_id);
    return { id: String(d.params.client_id), name: c?.name ?? String(d.params.client_id) };
  };

  r.get('/details', ah(async (req, res) => {
    const d = await details(req, res);
    const s = await loadSession(req);
    const signedIn = s?.mfaDone ? s.user : undefined;
    // On the company step, the person must be the one the product sign-in started with.
    const forThisPerson = signedIn && (d.prompt.name === 'login' || d.session?.accountId === signedIn.id);
    res.json({
      uid: d.uid, prompt: d.prompt.name, reasons: d.prompt.reasons, client: clientOf(d),
      user: forThisPerson ? { name: signedIn.name, email: signedIn.email, verified: !!signedIn.emailVerifiedAt } : null,
      companies: forThisPerson && d.prompt.name === 'consent' ? await companiesOf(signedIn.id) : undefined,
    });
  }));

  /** Step 1: the person is signed in on the account site; tell the product who it is. */
  r.post('/login', ah(async (req, res) => {
    const d = await details(req, res);
    if (d.prompt.name !== 'login') throw new HttpError(400, 'This step is already done.', undefined, 'WRONG_STEP');
    const s = await loadSession(req);
    if (!s?.mfaDone) throw new HttpError(401, 'Please sign in.', undefined, 'SIGNED_OUT');
    if (!s.user.emailVerifiedAt) throw new HttpError(403, 'Confirm your email address first: open the link we emailed you.', undefined, 'EMAIL_NOT_VERIFIED');
    const companies = await companiesOf(s.user.id);
    if (!companies.length) throw new HttpError(403, 'Your account is not part of any company yet. Ask your company\'s administrator to invite you.', undefined, 'NO_COMPANY');
    // With one company the grant is made by the provider (loadExistingGrant); with several, the next step asks.
    const result = { login: { accountId: s.user.id, amr: s.amr, remember: true } };
    res.json({ redirect: await provider.interactionResult(req, res, result, { mergeWithLastSubmission: false }) });
  }));

  /** Step 2: the company to use in this product. */
  r.post('/company', ah(async (req, res) => {
    const d = await details(req, res);
    if (d.prompt.name !== 'consent') throw new HttpError(400, 'This step is already done.', undefined, 'WRONG_STEP');
    const { companyId } = validate(z.object({ companyId: z.uuid() }), req.body);
    const s = await loadSession(req);
    if (!s?.mfaDone || s.user.id !== d.session?.accountId) throw new HttpError(401, 'Please sign in.', undefined, 'SIGNED_OUT');
    await roleIn(s.user.id, companyId);
    const grantId = await grantFor(provider, { grantId: d.grantId, clientId: String(d.params.client_id), userId: s.user.id, scope: d.params.scope }, companyId);
    res.json({ redirect: await provider.interactionResult(req, res, { consent: { grantId } }, { mergeWithLastSubmission: true }) });
  }));

  r.post('/abort', ah(async (req, res) => {
    await details(req, res);
    res.json({ redirect: await provider.interactionResult(req, res, { error: 'access_denied', error_description: 'The person stopped signing in.' }, { mergeWithLastSubmission: false }) });
  }));

  return r;
}
