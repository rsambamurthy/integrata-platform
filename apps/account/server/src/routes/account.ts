/** My account (profile, password, two-step, sessions) and my companies (details, people, invitations, products). */
import { Router } from 'express';
import { HttpError, ah, validate, z } from '@integrata/server-kit';
import { COMPANY_ROLES } from '../db/schema.js';
import { audit } from '../lib/audit.js';
import { assertAdmin, cancelInvite, changeRole, companiesOf, companyView, createCompany, invite, members, removeMember, roleIn, updateCompany } from '../services/companies.js';
import { requireUser, revokeSessions } from '../services/sessions.js';
import { changePassword, disableMfa, enableMfa, mfaRequired, resetMfa, startMfa, updateProfile, userById } from '../services/users.js';

const role = z.enum(COMPANY_ROLES);
const country = z.string().regex(/^[A-Za-z]{2}$/, { error: 'Use a two-letter country code.' }).nullable().optional();

export function meRoutes() {
  const r = Router();
  r.use(requireUser);

  r.get('/', ah(async (req, res) => {
    const u = (await userById(req.signed!.user.id))!;
    res.json({
      id: u.id, name: u.name, email: u.email, verified: !!u.emailVerifiedAt,
      mfa: { enabled: !!u.mfaEnabledAt, required: await mfaRequired({ ...u, mfaEnabledAt: null }), recoveryLeft: u.recoveryCodes.length },
      companies: await companiesOf(u.id),
    });
  }));

  r.patch('/', ah(async (req, res) => {
    await updateProfile(req.signed!.user, validate(z.object({ name: z.string().trim().min(1).max(120) }), req.body));
    res.json({ ok: true });
  }));

  r.post('/password', ah(async (req, res) => {
    const input = validate(z.object({ current: z.string().max(200), next: z.string().max(200) }), req.body);
    await changePassword(req.signed!.user, input.current, input.next);
    await revokeSessions(req.signed!.user.id, req.signed!.sessionId);
    res.json({ ok: true });
  }));

  r.post('/mfa/setup', ah(async (req, res) => { res.json(await startMfa((await userById(req.signed!.user.id))!)); }));
  r.post('/mfa/enable', ah(async (req, res) => {
    const { code } = validate(z.object({ code: z.string().trim().length(6) }), req.body);
    res.json({ codes: await enableMfa((await userById(req.signed!.user.id))!, code) });
  }));
  r.post('/mfa/disable', ah(async (req, res) => {
    const input = validate(z.object({ password: z.string().max(200), code: z.string().trim().min(6).max(20) }), req.body);
    await disableMfa(req.signed!.user, input.password, input.code);
    res.json({ ok: true });
  }));

  /** Signs out every other browser and product session started from them. */
  r.post('/sessions/revoke-others', ah(async (req, res) => {
    await revokeSessions(req.signed!.user.id, req.signed!.sessionId);
    await audit({ actorId: req.signed!.user.id, userId: req.signed!.user.id, action: 'SIGNED_OUT_ELSEWHERE' });
    res.json({ ok: true });
  }));

  return r;
}

export function companyRoutes() {
  const r = Router();
  r.use(requireUser);
  const me = (req: Express.Request) => req.signed!.user;

  r.post('/', ah(async (req, res) => {
    const input = validate(z.object({ name: z.string().trim().min(2).max(160), country: z.string().regex(/^[A-Za-z]{2}$/).optional() }), req.body);
    const c = await createCompany(me(req), input);
    res.status(201).json({ id: c.id });
  }));

  r.get('/:id', ah(async (req, res) => { res.json(await companyView(me(req), req.params.id)); }));

  r.patch('/:id', ah(async (req, res) => {
    const input = validate(z.object({ name: z.string().trim().min(2).max(160).optional(), country, requireMfa: z.boolean().optional() }), req.body);
    await updateCompany(me(req), req.params.id, input);
    res.json({ ok: true });
  }));

  r.get('/:id/members', ah(async (req, res) => { res.json(await members(me(req), req.params.id)); }));

  r.post('/:id/invites', ah(async (req, res) => {
    const input = validate(z.object({ email: z.email({ error: 'Enter a valid email address.' }), role }), req.body);
    res.status(201).json(await invite(me(req), req.params.id, input));
  }));
  r.delete('/:id/invites/:inviteId', ah(async (req, res) => { await cancelInvite(me(req), req.params.id, req.params.inviteId); res.json({ ok: true }); }));

  r.patch('/:id/members/:userId', ah(async (req, res) => {
    const input = validate(z.object({ role }), req.body);
    await changeRole(me(req), req.params.id, req.params.userId, input.role);
    res.json({ ok: true });
  }));
  r.delete('/:id/members/:userId', ah(async (req, res) => { await removeMember(me(req), req.params.id, req.params.userId); res.json({ ok: true }); }));

  /** An administrator turns two-step off for someone who lost their phone and codes, so they can set it up again. */
  r.post('/:id/members/:userId/reset-mfa', ah(async (req, res) => {
    await assertAdmin(me(req).id, req.params.id);
    await roleIn(req.params.userId, req.params.id);
    if (req.params.userId === me(req).id) throw new HttpError(400, 'Ask another administrator to do this for you.', undefined, 'SELF');
    await resetMfa(me(req).id, (await userById(req.params.userId))!, req.params.id);
    res.json({ ok: true });
  }));

  return r;
}
