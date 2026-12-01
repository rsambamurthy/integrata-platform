import { describe, expect, it } from 'vitest';
import { companyToLink, matchIntegrataUser, usedTwoStep, type IntegrataIdentity } from '../src/index.js';

interface U { id: string; email: string; sub?: string; off?: boolean }
const who = (o: Partial<IntegrataIdentity> = {}): IntegrataIdentity => ({
  sub: 's1', email: 'a@x.test', emailVerified: true, name: 'A', org: { id: 'org1', name: 'Acme', role: 'MEMBER' }, amr: ['pwd'], idToken: 't', ...o,
});

function world(users: U[], opts: { twoStep?: boolean } = {}) {
  const refused: string[] = [];
  const hooks = {
    product: 'VendorGate',
    workspaceFor: async (org: string) => (org === 'org1' ? { id: 'w1' } : undefined),
    userBySub: async (_w: unknown, sub: string) => users.find((u) => u.sub === sub),
    userByEmail: async (_w: unknown, email: string) => users.find((u) => u.email === email),
    subOf: (u: U) => u.sub,
    link: async (_w: unknown, u: U, sub: string) => { u.sub = sub; },
    disabled: (u: U) => !!u.off,
    requiresTwoStep: () => !!opts.twoStep,
    refused: async (_w: unknown, r: string) => { refused.push(r); },
  };
  return { hooks, refused };
}

describe('matchIntegrataUser', () => {
  it('matches by confirmed email the first time and links the account', async () => {
    const users: U[] = [{ id: 'u1', email: 'a@x.test' }];
    const { hooks } = world(users);
    expect((await matchIntegrataUser(who(), hooks)).user.id).toBe('u1');
    expect(users[0].sub).toBe('s1');
    // Next time by account, even with a new email address.
    expect((await matchIntegrataUser(who({ email: 'new@x.test' }), hooks)).user.id).toBe('u1');
  });

  it('never matches an unconfirmed email or takes over a user linked to another account', async () => {
    const { hooks, refused } = world([{ id: 'u1', email: 'a@x.test', sub: 'other' }, { id: 'u2', email: 'b@x.test' }]);
    await expect(matchIntegrataUser(who(), hooks)).rejects.toMatchObject({ code: 'NO_USER', status: 403 });
    await expect(matchIntegrataUser(who({ email: 'b@x.test', emailVerified: false }), hooks)).rejects.toMatchObject({ code: 'NO_USER' });
    expect(refused).toEqual(['no user', 'no user']);
  });

  it('refuses unlinked companies, people without a company, disabled users and missing two-step', async () => {
    const { hooks } = world([{ id: 'u1', email: 'a@x.test', off: true }]);
    await expect(matchIntegrataUser(who({ org: { id: 'zzz', name: 'Initech', role: 'OWNER' } }), hooks)).rejects.toMatchObject({ code: 'NOT_LINKED', message: expect.stringContaining('Initech isn’t linked to a VendorGate workspace') });
    await expect(matchIntegrataUser(who({ org: undefined }), hooks)).rejects.toMatchObject({ code: 'NO_COMPANY' });
    await expect(matchIntegrataUser(who(), hooks)).rejects.toMatchObject({ code: 'DISABLED' });
    const strict = world([{ id: 'u1', email: 'a@x.test' }], { twoStep: true }).hooks;
    await expect(matchIntegrataUser(who(), strict)).rejects.toMatchObject({ code: 'NEEDS_MFA' });
    expect((await matchIntegrataUser(who({ amr: ['pwd', 'otp'] }), strict)).user.id).toBe('u1');
  });

  it('only owners and administrators link a company; two-step is otp or a recovery code', () => {
    expect(() => companyToLink(who())).toThrow(/Only an owner or administrator of Acme/);
    expect(companyToLink(who({ org: { id: 'org1', name: 'Acme', role: 'ADMIN' } })).id).toBe('org1');
    expect(usedTwoStep({ amr: ['pwd', 'mfa'] })).toBe(true);
    expect(usedTwoStep({ amr: ['pwd'] })).toBe(false);
  });
});
