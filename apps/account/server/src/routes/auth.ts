/** Signing in and out of the account site, sign-up, email confirmation, password reset and invitations. */
import { Router } from 'express';
import { HttpError, ah, failureLimit, rateLimit, validate, z } from '@integrata/server-kit';
import { audit } from '../lib/audit.js';
import { acceptInvite, inviteInfo } from '../services/companies.js';
import { createSession, destroySession, loadSession, markMfaDone, requirePasswordStep } from '../services/sessions.js';
import { checkLogin, checkMfaCode, enableMfa, forgotPassword, mfaRequired, resetPassword, sendVerification, signUp, startMfa, userById, verifyEmail } from '../services/users.js';

const email = z.email({ error: 'Enter a valid email address.' }).max(200);
const password = z.string().min(1, { error: 'Enter your password.' }).max(200);
const name = z.string().trim().min(1, { error: 'Enter your name.' }).max(120);
const country = z.string().regex(/^[A-Za-z]{2}$/, { error: 'Use a two-letter country code.' }).optional();

/** Where the sign-in stands after the password: done, two-step code needed, or two-step to be set up first. */
async function nextStep(userId: string, mfaDone: boolean) {
  const user = (await userById(userId))!;
  if (mfaDone) return { step: 'done' as const };
  return { step: user.mfaEnabledAt ? 'mfa' as const : 'mfa-setup' as const };
}

export function authRoutes() {
  const r = Router();
  const tries = rateLimit({ windowMs: 15 * 60_000, max: 20 });
  const mails = rateLimit({ windowMs: 60 * 60_000, max: 10 });
  const codeFails = failureLimit({ windowMs: 15 * 60_000, max: 10 });

  r.get('/session', ah(async (req, res) => {
    const s = await loadSession(req);
    if (!s) return res.json({ signedIn: false });
    res.json({ signedIn: true, ...(await nextStep(s.user.id, s.mfaDone)), user: { name: s.user.name, email: s.user.email, verified: !!s.user.emailVerifiedAt } });
  }));

  r.post('/login', tries, ah(async (req, res) => {
    const input = validate(z.object({ email, password }), req.body);
    const user = await checkLogin(input.email, input.password);
    const needsMfa = await mfaRequired(user);
    await createSession(req, res, user, { mfaDone: !needsMfa, amr: ['pwd'] });
    await audit({ actorId: user.id, userId: user.id, action: 'SIGNED_IN', detail: { ip: req.ip } });
    res.json(await nextStep(user.id, !needsMfa));
  }));

  /** Second step: a code from the authenticator app, or a recovery code. */
  r.post('/mfa', tries, requirePasswordStep, ah(async (req, res) => {
    const { code } = validate(z.object({ code: z.string().trim().min(6).max(20) }), req.body);
    const s = req.signed!;
    if (codeFails.blocked(s.user.id)) throw new HttpError(429, 'Too many wrong codes. Wait 15 minutes and try again.', undefined, 'RATE_LIMITED');
    const how = await checkMfaCode(s.user, code);
    if (!how) { codeFails.fail(s.user.id); throw new HttpError(400, 'That code is not right.', undefined, 'BAD_CODE'); }
    codeFails.clear(s.user.id);
    await markMfaDone(s.sessionId, ['pwd', how === 'otp' ? 'otp' : 'mfa']);
    res.json({ step: 'done' });
  }));

  /** Two-step set-up during sign-in, when a company requires it and the person has not set it up yet. */
  r.post('/mfa/setup', requirePasswordStep, ah(async (req, res) => {
    if (req.signed!.user.mfaEnabledAt) throw new HttpError(409, 'Two-step sign-in is already on.', undefined, 'MFA_ON');
    res.json(await startMfa(req.signed!.user));
  }));
  r.post('/mfa/enable', requirePasswordStep, ah(async (req, res) => {
    const { code } = validate(z.object({ code: z.string().trim().length(6) }), req.body);
    const user = (await userById(req.signed!.user.id))!;
    const codes = await enableMfa(user, code);
    await markMfaDone(req.signed!.sessionId, ['pwd', 'otp']);
    res.json({ codes });
  }));

  r.post('/logout', ah(async (req, res) => {
    const s = await loadSession(req);
    await destroySession(req, res);
    if (s) await audit({ actorId: s.user.id, userId: s.user.id, action: 'SIGNED_OUT' });
    res.json({ ok: true });
  }));

  r.post('/signup', tries, ah(async (req, res) => {
    const input = validate(z.object({ companyName: z.string().trim().min(2, { error: 'Enter your company\'s name.' }).max(160), country, name, email, password: z.string().max(200) }), req.body);
    const { user } = await signUp(input);
    await createSession(req, res, user, { mfaDone: true, amr: ['pwd'] });
    res.status(201).json({ step: 'done', verify: true });
  }));

  r.post('/verify', ah(async (req, res) => {
    const { token } = validate(z.object({ token: z.string().min(20).max(100) }), req.body);
    await verifyEmail(token);
    res.json({ ok: true });
  }));

  r.post('/verify/resend', mails, requirePasswordStep, ah(async (req, res) => {
    await sendVerification(req.signed!.user);
    res.json({ ok: true });
  }));

  r.post('/forgot', mails, ah(async (req, res) => {
    const input = validate(z.object({ email }), req.body);
    await forgotPassword(input.email);
    res.json({ ok: true });
  }));

  r.post('/reset', tries, ah(async (req, res) => {
    const input = validate(z.object({ token: z.string().min(20).max(100), password: z.string().max(200) }), req.body);
    const user = await resetPassword(input.token, input.password);
    // Signed in again here, unless two-step is needed (then the normal sign-in asks for the code).
    if (!(await mfaRequired(user))) { await createSession(req, res, user, { mfaDone: true, amr: ['pwd'] }); return res.json({ step: 'done' }); }
    res.json({ step: 'signin' });
  }));

  r.get('/invite/:token', ah(async (req, res) => {
    const info = await inviteInfo(req.params.token);
    const s = await loadSession(req);
    res.json({ ...info, signedInAs: s?.mfaDone ? s.user.email : null });
  }));

  r.post('/invite/:token/accept', tries, ah(async (req, res) => {
    const input = validate(z.object({ name: name.optional(), password: z.string().max(200).optional() }), req.body ?? {});
    const s = await loadSession(req);
    const signedIn = s?.mfaDone ? s.user : undefined;
    const { user } = await acceptInvite(req.params.token, signedIn, input.name && input.password ? { name: input.name, password: input.password } : undefined);
    if (!signedIn) {
      const needsMfa = await mfaRequired(user);
      await createSession(req, res, user, { mfaDone: !needsMfa, amr: ['pwd'] });
      return res.json(await nextStep(user.id, !needsMfa));
    }
    res.json({ step: 'done' });
  }));

  return r;
}
