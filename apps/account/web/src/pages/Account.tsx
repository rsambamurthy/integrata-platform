/** Signed-in screens: My account (profile, password, two-step) and each company (details, products, people). */
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Navigate, Route, Routes, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { Alert, AppFrame, Badge, Button, Card, Field, FieldGrid, Modal, NavIcon, PageHeader, Spinner, Table, TwoStepCard, fmtDate, monogram, useToast, type FrameEntry } from '@integrata/ui';
import { api, del, patch, post, type Me } from '../api';
import { ResendVerification, roleLabel } from './SignIn';

export function AccountShell() {
  const nav = useNavigate();
  const [me, setMe] = useState<Me>();
  const reload = useCallback(() => api<Me>('/api/me').then(setMe, (e) => { if (e.status === 401) nav(`/signin?next=${encodeURIComponent(location.pathname)}`, { replace: true }); }), [nav]);
  useEffect(() => { reload(); }, [reload]);
  if (!me) return <div className="center pad"><Spinner /></div>;

  const entries: FrameEntry[] = [
    { to: '/account', label: 'My account', icon: 'users', end: true },
    ...(me.companies.length ? [{ key: 'companies', label: 'Companies', icon: 'workspace', items: me.companies.map((c) => ({ to: `/companies/${c.id}`, label: c.name, icon: 'workspace' })) }] : []),
  ];
  const signOut = async () => { await post('/api/auth/logout'); nav('/signin?signedOut=1', { replace: true }); };
  return (
    <AppFrame prefsKey="ia-frame" product="Integrata account" workspace={me.companies[0]?.name ?? 'Integrata'} entries={entries}
      user={{ initials: monogram(me.name), name: me.name, role: me.email, to: '/account' }}
      actions={<button className="af-hbtn" onClick={signOut} title="Sign out" aria-label="Sign out"><NavIcon name="logout" size={18} /></button>}>
      <Routes>
        <Route path="/account" element={<MyAccount me={me} reload={reload} />} />
        <Route path="/companies/:id" element={<CompanyPage me={me} reload={reload} />} />
        <Route path="*" element={<Navigate to="/account" replace />} />
      </Routes>
    </AppFrame>
  );
}

function MyAccount({ me, reload }: { me: Me; reload: () => unknown }) {
  const toast = useToast();
  const [params] = useSearchParams();
  const [name, setName] = useState(me.name);
  const [pw, setPw] = useState({ current: '', next: '' });
  const [newCompany, setNewCompany] = useState<{ name: string; country: string } | null>(null);
  const nav = useNavigate();
  const save = (fn: () => Promise<unknown>, done: string) => async (e?: FormEvent) => { e?.preventDefault(); try { await fn(); toast(done); await reload(); } catch (x) { toast((x as Error).message, 'error'); } };

  return (
    <div className="page account-main">
      <PageHeader title="My account" sub="One Integrata account signs you in to every product your companies use." />
      {params.get('welcome') && <Alert kind="success">Welcome to Integrata. Confirm your email address with the link we sent to {me.email}.</Alert>}
      {!me.verified && !params.get('welcome') && <Alert kind="warning">Your email address is not confirmed yet. Products ask for it before you can sign in.</Alert>}
      {!me.verified && <div><ResendVerification /></div>}

      <Card title="Profile">
        <form className="field-row" onSubmit={save(() => patch('/api/me', { name }), 'Saved')}>
          <Field label="Name"><input value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" /></Field>
          <Field label="Email address"><input value={me.email} readOnly /></Field>
          <Button type="submit" variant="secondary">Save</Button>
        </form>
      </Card>

      <Card title="Password">
        <form className="field-row" onSubmit={save(async () => { await post('/api/me/password', pw); setPw({ current: '', next: '' }); }, 'Password changed. Other sessions were signed out.')}>
          <Field label="Current password"><input type="password" value={pw.current} onChange={(e) => setPw({ ...pw, current: e.target.value })} autoComplete="current-password" required /></Field>
          <Field label="New password" help="At least 10 characters, with letters and numbers."><input type="password" value={pw.next} onChange={(e) => setPw({ ...pw, next: e.target.value })} autoComplete="new-password" required /></Field>
          <Button type="submit" variant="secondary">Change password</Button>
        </form>
      </Card>

      <TwoStepCard enabled={me.mfa.enabled} required={me.mfa.required} onChange={reload} api={{
        setup: () => post('/api/me/mfa/setup'),
        enable: async (code) => (await post<{ codes: string[] }>('/api/me/mfa/enable', { code })).codes,
        disable: (input) => post('/api/me/mfa/disable', input),
      }} />
      {me.mfa.enabled && me.mfa.recoveryLeft < 4 && <Alert kind="warning">You have {me.mfa.recoveryLeft} recovery codes left. Turn two-step off and on again to get new ones.</Alert>}

      <Card title="Companies" actions={<Button small variant="secondary" onClick={() => setNewCompany({ name: '', country: 'IN' })}>Add a company</Button>}>
        <Table rows={me.companies} onRowClick={(c) => nav(`/companies/${c.id}`)} empty="You are not in any company yet. Ask an administrator to invite you." columns={[
          { key: 'name', label: 'Company' },
          { label: 'Your role', render: (c) => <Badge>{roleLabel(c.role)}</Badge> },
          { label: 'Two-step sign-in', render: (c) => (c.requireMfa ? 'Required' : 'Optional') },
        ]} />
      </Card>

      <Card title="Sessions">
        <p className="muted small">Signed in on a computer you no longer use? Sign out everywhere else, including the products.</p>
        <Button small variant="secondary" onClick={save(() => post('/api/me/sessions/revoke-others'), 'Signed out everywhere else')}>Sign out everywhere else</Button>
      </Card>

      {newCompany && (
        <Modal title="Add a company" onClose={() => setNewCompany(null)} footer={<>
          <Button variant="secondary" onClick={() => setNewCompany(null)}>Cancel</Button>
          <Button onClick={save(async () => { const c = await post<{ id: string }>('/api/companies', newCompany); setNewCompany(null); nav(`/companies/${c.id}`); }, 'Company added')}>Add company</Button>
        </>}>
          <p className="muted small">For another legal entity of your group. You'll be its owner.</p>
          <FieldGrid cols={2}>
            <Field label="Company name" required><input value={newCompany.name} onChange={(e) => setNewCompany({ ...newCompany, name: e.target.value })} autoFocus /></Field>
            <Field label="Country"><input value={newCompany.country} maxLength={2} onChange={(e) => setNewCompany({ ...newCompany, country: e.target.value })} /></Field>
          </FieldGrid>
        </Modal>
      )}
    </div>
  );
}

interface CompanyView { id: string; name: string; country: string | null; requireMfa: boolean; role: string; products: { id: string; name: string; firstAt: string; lastAt: string }[] }
interface Person { id: string; name: string; email: string; role: string; mfa: boolean; verified: boolean; since: string }
interface Invite { id: string; email: string; role: string; expiresAt: string }

function CompanyPage({ me, reload }: { me: Me; reload: () => unknown }) {
  const { id } = useParams();
  const toast = useToast();
  const nav = useNavigate();
  const [c, setC] = useState<CompanyView>();
  const [people, setPeople] = useState<{ people: Person[]; invites: Invite[] }>();
  const [edit, setEdit] = useState<{ name: string; country: string }>();
  const [inv, setInv] = useState({ email: '', role: 'MEMBER' });
  const load = useCallback(async () => {
    const [view, list] = await Promise.all([api<CompanyView>(`/api/companies/${id}`), api(`/api/companies/${id}/members`)]);
    setC(view); setPeople(list); setEdit({ name: view.name, country: view.country ?? '' });
  }, [id]);
  useEffect(() => { load().catch((e) => toast(e.message, 'error')); }, [load]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!c || !people || !edit) return <Spinner />;

  const admin = c.role !== 'MEMBER';
  const act = (fn: () => Promise<unknown>, done: string) => async (e?: FormEvent) => {
    e?.preventDefault();
    try { await fn(); toast(done); await load(); await reload(); } catch (x) { toast((x as Error).message, 'error'); }
  };
  const roles = c.role === 'OWNER' ? ['OWNER', 'ADMIN', 'MEMBER'] : ['ADMIN', 'MEMBER'];

  return (
    <div className="page account-main">
      <PageHeader title={c.name} sub={`Your role: ${roleLabel(c.role)}`} />

      <Card title="Company">
        {admin ? (
          <form className="field-row" onSubmit={act(() => patch(`/api/companies/${id}`, { name: edit.name, country: edit.country || null }), 'Saved')}>
            <Field label="Name"><input value={edit.name} onChange={(e) => setEdit({ ...edit, name: e.target.value })} /></Field>
            <Field label="Country"><input value={edit.country} maxLength={2} onChange={(e) => setEdit({ ...edit, country: e.target.value })} /></Field>
            <Button type="submit" variant="secondary">Save</Button>
          </form>
        ) : <p>{c.name}{c.country ? ` · ${c.country}` : ''}</p>}
        <label className="check-row">
          <input type="checkbox" checked={c.requireMfa} disabled={!admin} onChange={act(() => patch(`/api/companies/${id}`, { requireMfa: !c.requireMfa }), 'Saved')} />
          <span>Everyone must use two-step sign-in <span className="muted small">(people without it set it up the next time they sign in)</span></span>
        </label>
      </Card>

      <Card title="Products">
        <Table rows={c.products} empty="No one has signed in to an Integrata product for this company yet." columns={[
          { key: 'name', label: 'Product' },
          { label: 'First used', render: (p) => fmtDate(p.firstAt) },
          { label: 'Last sign-in', render: (p) => fmtDate(p.lastAt) },
        ]} />
      </Card>

      <Card title="People">
        <Table rows={people.people} columns={[
          { label: 'Name', render: (p) => <><div className="strong">{p.name}{p.id === me.id ? ' (you)' : ''}</div><div className="muted small">{p.email}</div></> },
          { label: 'Role', render: (p) => (admin && p.id !== me.id && (c.role === 'OWNER' || p.role !== 'OWNER')
            ? <select aria-label={`Role of ${p.name}`} value={p.role} onChange={(e) => act(() => patch(`/api/companies/${id}/members/${p.id}`, { role: e.target.value }), 'Role changed')()}>
                {roles.map((r) => <option key={r} value={r}>{roleLabel(r)}</option>)}
              </select>
            : <Badge>{roleLabel(p.role)}</Badge>) },
          { label: 'Two-step', render: (p) => <Badge tone={p.mfa ? 'success' : 'neutral'}>{p.mfa ? 'On' : 'Off'}</Badge> },
          { label: '', align: 'right', render: (p) => (
            <div className="btn-row">
              {admin && p.id !== me.id && p.mfa && <Button small variant="ghost" onClick={act(() => post(`/api/companies/${id}/members/${p.id}/reset-mfa`), 'Two-step sign-in reset')}>Reset two-step</Button>}
              {admin && p.id !== me.id && <Button small variant="danger-ghost" onClick={act(() => del(`/api/companies/${id}/members/${p.id}`), 'Removed')}>Remove</Button>}
              {p.id === me.id && <Button small variant="danger-ghost" onClick={act(async () => { await del(`/api/companies/${id}/members/${p.id}`); nav('/account'); }, 'You left the company')}>Leave</Button>}
            </div>
          ) },
        ]} />
      </Card>

      {admin && (
        <Card title="Invite someone">
          <form className="field-row" onSubmit={act(async () => { await post(`/api/companies/${id}/invites`, inv); setInv({ email: '', role: 'MEMBER' }); }, 'Invitation sent')}>
            <Field label="Email address"><input type="email" value={inv.email} onChange={(e) => setInv({ ...inv, email: e.target.value })} required /></Field>
            <Field label="Role"><select value={inv.role} onChange={(e) => setInv({ ...inv, role: e.target.value })}>{roles.map((r) => <option key={r} value={r}>{roleLabel(r)}</option>)}</select></Field>
            <Button type="submit">Send invitation</Button>
          </form>
          {people.invites.length > 0 && (
            <Table compact rows={people.invites} columns={[
              { key: 'email', label: 'Invited' },
              { label: 'Role', render: (i) => roleLabel(i.role) },
              { label: 'Link works until', render: (i) => fmtDate(i.expiresAt) },
              { label: '', align: 'right', render: (i) => <Button small variant="ghost" onClick={act(() => del(`/api/companies/${id}/invites/${i.id}`), 'Invitation cancelled')}>Cancel</Button> },
            ]} />
          )}
        </Card>
      )}
    </div>
  );
}
