import type { NextFunction, Request, Response } from 'express';
import { HttpError } from './http.js';

/**
 * One permission catalogue per product (STANDARD.md 2.6), the same model everywhere:
 * - permission codes are `area.action`, grouped for the Roles screen;
 * - a permission may need others (`requires`: editing needs viewing) — `normalise` adds them;
 * - a permission may belong to a product feature (`feature`, or a list = any of them): without it, it is hidden
 *   on the Roles screen and grants nothing;
 * - roles bundle permissions and a user can hold several roles; the built-in roles are listed here and each
 *   workspace stores its own copies, which it may change (except `locked` ones);
 * - approval authority is not a permission: approval levels are assigned to roles.
 *
 * The catalogue is pure data and functions, so the product's server (enforcement) and its screens (what to show)
 * read the same one. Lifted from VendorGate (`lib/permissions.ts`) and Quayly (`engines/permissions.js`).
 */
export interface PermissionItem<C extends string = string> {
  code: C;
  label: string;
  /** Permissions this one needs; added automatically. */
  requires?: readonly C[];
  /** The plan feature this belongs to; a list = any of them. */
  feature?: string | readonly string[];
}
export interface PermissionGroup<C extends string = string> { name: string; items: readonly PermissionItem<C>[] }
export interface RoleDef<C extends string = string> {
  key: string;
  name: string;
  description?: string;
  /** 'all' = every permission in the catalogue (now and later). */
  permissions: readonly C[] | 'all';
  /** Cannot be edited (e.g. Administrator). */
  locked?: boolean;
  /** Created only when the plan has this feature. */
  feature?: string;
}
export type Features = Record<string, boolean | undefined>;

export interface Permissions<C extends string> {
  groups: readonly PermissionGroup<C>[];
  items: readonly PermissionItem<C>[];
  codes: readonly C[];
  roles: readonly RoleDef<C>[];
  has(code: string): code is C;
  label(code: C): string;
  /** Known codes only, plus everything they require, in catalogue order. */
  normalise(list: Iterable<string> | null | undefined): C[];
  /** Whether the plan has the feature a permission belongs to (no features given = everything is in the plan). */
  inPlan(code: C, features?: Features): boolean;
  /** The groups to show on the Roles screen for these plan features (empty groups dropped). */
  visible(features?: Features): PermissionGroup<C>[];
  /** What a set of permissions (from all of a user's roles) actually allows. */
  effective(list: Iterable<string> | null | undefined, features?: Features): Set<C>;
  /** The permissions of a built-in role, normalised. */
  roleDefaults(key: string): C[];
  /** The built-in roles a workspace with these features gets. */
  rolesFor(features?: Features): RoleDef<C>[];
  /**
   * Express guard: the request passes when `get(req)` holds **every** code in `need`
   * (`anyOf` = at least one). No permissions → 401; missing ones → 403 `PERMISSION_DENIED`.
   */
  require(get: PermissionSource, need: C | readonly C[], opts?: { anyOf?: boolean; message?: string }): (req: Request, res: Response, next: NextFunction) => void;
}
/** Where a request's permissions come from (the session, an API key…); undefined = not signed in. */
export type PermissionSource = (req: Request) => Iterable<string> | undefined | Promise<Iterable<string> | undefined>;

export function definePermissions<const C extends string>(def: { groups: readonly PermissionGroup<C>[]; roles: readonly RoleDef<C>[] }): Permissions<C> {
  const items = def.groups.flatMap((g) => g.items);
  const codes = items.map((i) => i.code);
  const byCode = new Map(items.map((i) => [i.code as string, i]));
  if (byCode.size !== codes.length) throw new Error('definePermissions: a permission code is listed twice');
  for (const i of items) for (const r of i.requires ?? []) if (!byCode.has(r)) throw new Error(`definePermissions: ${i.code} requires unknown ${r}`);
  for (const r of def.roles) if (r.permissions !== 'all') for (const p of r.permissions) if (!byCode.has(p)) throw new Error(`definePermissions: role ${r.key} has unknown ${p}`);

  const has = (code: string): code is C => byCode.has(code);
  const normalise = (list: Iterable<string> | null | undefined): C[] => {
    const out = new Set<string>();
    const add = (c: string) => { if (!has(c) || out.has(c)) return; out.add(c); for (const r of byCode.get(c)!.requires ?? []) add(r); };
    for (const c of list ?? []) add(c);
    return codes.filter((c) => out.has(c));
  };
  const inPlan = (code: C, features?: Features) => {
    const f = byCode.get(code)?.feature;
    if (!features || !f) return true;
    return typeof f === 'string' ? !!features[f] : f.some((x) => features[x]);
  };
  const effective = (list: Iterable<string> | null | undefined, features?: Features) => new Set(normalise(list).filter((c) => inPlan(c, features)));
  const roleDefaults = (key: string): C[] => {
    const r = def.roles.find((x) => x.key === key);
    if (!r) return [];
    return r.permissions === 'all' ? [...codes] : normalise(r.permissions);
  };

  return {
    groups: def.groups,
    items,
    codes,
    roles: def.roles,
    has,
    label: (code) => byCode.get(code)?.label ?? code,
    normalise,
    inPlan,
    visible: (features) => def.groups
      .map((g) => ({ ...g, items: g.items.filter((i) => inPlan(i.code, features)) }))
      .filter((g) => g.items.length > 0),
    effective,
    roleDefaults,
    rolesFor: (features) => def.roles.filter((r) => !r.feature || !features || !!features[r.feature]),
    require(get, need, opts = {}) {
      const wanted = (Array.isArray(need) ? need : [need]) as C[];
      for (const w of wanted) if (!has(w)) throw new Error(`require: unknown permission ${w}`);
      return (req, _res, next) => {
        Promise.resolve(get(req)).then((perms) => {
          if (!perms) return next(new HttpError(401, 'Please sign in', undefined, 'UNAUTHENTICATED'));
          const set = perms instanceof Set ? (perms as Set<string>) : new Set(perms);
          const ok = opts.anyOf ? wanted.some((w) => set.has(w)) : wanted.every((w) => set.has(w));
          if (ok) return next();
          next(new HttpError(403, opts.message ?? 'You do not have access to this. Ask an administrator to add it to one of your roles.', undefined, 'PERMISSION_DENIED'));
        }, next);
      };
    },
  };
}
