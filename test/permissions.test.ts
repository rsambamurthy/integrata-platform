import { describe, expect, it } from 'vitest';
import express from 'express';
import request from 'supertest';
import { definePermissions, errorHandler } from '../src/index.js';

const P = definePermissions({
  groups: [
    { name: 'Dues', items: [
      { code: 'dues.view', label: 'See bills' },
      { code: 'dues.manage', label: 'Raise bills', requires: ['dues.view'] },
    ] },
    { name: 'Contracts', items: [{ code: 'contracts.view', label: 'See contracts', feature: 'contracts' }] },
    { name: 'Administration', items: [{ code: 'users.manage', label: 'Users and roles' }] },
  ],
  roles: [
    { key: 'ADMIN', name: 'Administrator', permissions: 'all', locked: true },
    { key: 'TREASURER', name: 'Treasurer', permissions: ['dues.manage'] },
    { key: 'LEGAL', name: 'Legal', permissions: ['contracts.view'], feature: 'contracts' },
  ],
});

describe('definePermissions', () => {
  it('adds what a permission requires and drops unknown codes, in catalogue order', () => {
    expect(P.normalise(['users.manage', 'dues.manage', 'nope'])).toEqual(['dues.view', 'dues.manage', 'users.manage']);
    expect(P.roleDefaults('TREASURER')).toEqual(['dues.view', 'dues.manage']);
    expect(P.roleDefaults('ADMIN')).toEqual(P.codes);
  });

  it('hides and never grants a permission whose feature is not in the plan', () => {
    expect(P.visible({ contracts: false }).map((g) => g.name)).toEqual(['Dues', 'Administration']);
    expect(P.effective(['contracts.view', 'dues.view'], { contracts: false })).toEqual(new Set(['dues.view']));
    expect(P.effective(['contracts.view'], { contracts: true }).has('contracts.view')).toBe(true);
    expect(P.rolesFor({ contracts: false }).map((r) => r.key)).toEqual(['ADMIN', 'TREASURER']);
  });

  it('refuses a catalogue with mistakes', () => {
    expect(() => definePermissions({ groups: [{ name: 'A', items: [{ code: 'a.x', label: 'x', requires: ['a.y'] as never }] }], roles: [] })).toThrow(/unknown a.y/);
    expect(() => definePermissions({ groups: [{ name: 'A', items: [{ code: 'a.x', label: 'x' }, { code: 'a.x', label: 'y' }] }], roles: [] })).toThrow(/twice/);
  });

  it('guards routes: 401 without permissions, 403 PERMISSION_DENIED when one is missing', async () => {
    const app = express();
    app.use((req, _res, next) => { (req as never as { perms?: string[] }).perms = req.headers['x-perms'] === undefined ? undefined : String(req.headers['x-perms']).split(','); next(); });
    const get = (req: express.Request) => (req as never as { perms?: string[] }).perms;
    app.get('/bills', P.require(get, 'dues.view'), (_q, r) => r.json({ ok: true }));
    app.post('/bills', P.require(get, ['dues.view', 'dues.manage']), (_q, r) => r.json({ ok: true }));
    app.get('/either', P.require(async (req) => get(req), ['users.manage', 'dues.manage'], { anyOf: true }), (_q, r) => r.json({ ok: true }));
    app.use(errorHandler());
    expect((await request(app).get('/bills')).status).toBe(401);
    expect((await request(app).get('/bills').set('x-perms', 'dues.view')).status).toBe(200);
    const denied = await request(app).post('/bills').set('x-perms', 'dues.view');
    expect(denied.status).toBe(403);
    expect(denied.body.code).toBe('PERMISSION_DENIED');
    expect((await request(app).get('/either').set('x-perms', 'dues.manage')).status).toBe(200);
    expect(() => P.require(get, 'nope' as never)).toThrow(/unknown permission/);
  });
});
