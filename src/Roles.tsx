/**
 * The Roles screen pieces every product shares (Integrata Standard 2.6): a role card, the grouped permission picker
 * and the role picker on a user. Lifted from VendorGate (pages/admin/Roles.tsx, Users.tsx) and Quayly (pages/Roles.jsx).
 * The product supplies its catalogue (from the server kit's definePermissions, served by its API) and its own modal
 * and buttons; these pieces only need `@integrata/ui/roles.css`.
 */
export interface PermissionOption { code: string; label: string; requires?: readonly string[] }
export interface PermissionGroupOption { name: string; items: readonly PermissionOption[] }
export interface RoleSummary { id: string; key?: string; name: string; description?: string | null; permissions: readonly string[]; users?: number; builtIn?: boolean; locked?: boolean }

/** Ticking adds what a permission needs; unticking also removes what needed it. Result in catalogue order. */
export function togglePermission(groups: readonly PermissionGroupOption[], perms: readonly string[], code: string, on: boolean): string[] {
  const all = groups.flatMap((g) => g.items);
  const set = new Set(perms);
  if (on) {
    const add = (c: string) => { if (set.has(c)) return; set.add(c); for (const r of all.find((p) => p.code === c)?.requires ?? []) add(r); };
    add(code);
  } else {
    const drop = (c: string) => { set.delete(c); for (const p of all) if ((p.requires ?? []).includes(c) && set.has(p.code)) drop(p.code); };
    drop(code);
  }
  return all.map((p) => p.code).filter((c) => set.has(c));
}

/** Grouped checkboxes for a role's permissions. */
export function PermissionPicker({ groups, value, onChange, disabled }: {
  groups: readonly PermissionGroupOption[]; value: readonly string[]; onChange: (next: string[]) => void; disabled?: boolean;
}) {
  return (
    <div className="ig-perms">
      {groups.map((g) => {
        const on = g.items.filter((i) => value.includes(i.code)).length;
        return (
          <fieldset key={g.name} className="ig-perm-group">
            <legend>{g.name} <span className="ig-muted">{on}/{g.items.length}</span></legend>
            {g.items.map((i) => (
              <label key={i.code} className="ig-check">
                <input type="checkbox" disabled={disabled} checked={value.includes(i.code)}
                  onChange={(e) => onChange(togglePermission(groups, value, i.code, e.target.checked))} />
                <span><span className="ig-check-label">{i.label}</span><span className="ig-code">{i.code}</span></span>
              </label>
            ))}
          </fieldset>
        );
      })}
    </div>
  );
}

/** One role on the Roles screen: name, people holding it, description and its permissions as chips. */
export function RoleCard({ role, labelOf, actions, note }: {
  role: RoleSummary; labelOf: (code: string) => string; actions?: React.ReactNode; note?: React.ReactNode;
}) {
  return (
    <div className="ig-role-card">
      <div className="ig-role-head">
        <h3>{role.name}</h3>
        {role.users !== undefined && <span className="ig-muted">{role.users} {role.users === 1 ? 'person' : 'people'}</span>}
      </div>
      {role.description && <p className="ig-muted">{role.description}</p>}
      <div className="ig-chips">
        {role.permissions.length
          ? role.permissions.map((p) => <span key={p} className="ig-chip" title={labelOf(p)}>{labelOf(p)}</span>)
          : <span className="ig-muted">No permissions — approval role only</span>}
      </div>
      {note && <p className="ig-role-note">{note}</p>}
      {actions && <div className="ig-role-actions">{actions}</div>}
    </div>
  );
}

/** The roles a person holds (several allowed): everything any of their roles allows. */
export function RolePicker({ roles, value, onChange, disabled }: {
  roles: readonly RoleSummary[]; value: readonly string[]; onChange: (next: string[]) => void; disabled?: boolean;
}) {
  const toggle = (id: string) => onChange(value.includes(id) ? value.filter((x) => x !== id) : [...value, id]);
  return (
    <div className="ig-role-picker">
      {roles.map((r) => (
        <label key={r.id} className="ig-check">
          <input type="checkbox" disabled={disabled} checked={value.includes(r.id)} onChange={() => toggle(r.id)} />
          <span><span className="ig-check-label">{r.name}</span>{r.description && <span className="ig-muted ig-block">{r.description}</span>}</span>
        </label>
      ))}
    </div>
  );
}
