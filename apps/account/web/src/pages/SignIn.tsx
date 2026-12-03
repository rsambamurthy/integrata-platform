/**
 * Signing in, for the account site and for products (the /interaction/<uid> step). One set of steps:
 * password → two-step code (or setting two-step up when a company requires it) → done.
 */
import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { Alert, Badge, Button, Field, OtpInput, PublicPage, RecoveryCodes, Spinner, TwoStepSetup } from '@integrata/ui';
import { ApiError, api, post, safeNext, type Company } from '../api';

type Step = 'password' | 'mfa' | 'mfa-setup' | 'done';

/** The password and two-step steps. Calls onDone once the person is fully signed in. */
export function SignInSteps({ onDone, email: presetEmail }: { onDone: () => void; email?: string }) {
  const [step, setStep] = useState<Step>('password');
  const [email, setEmail] = useState(presetEmail ?? '');
  const [password, setPassword] = useState('');
  const [code, setCode] = useState('');
  const [setup, setSetup] = useState<{ qr: string; secret: string }>();
  const [codes, setCodes] = useState<string[]>();
  const [useRecovery, setUseRecovery] = useState(false);
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);

  const run = async (fn: () => Promise<void>) => { setError(undefined); setBusy(true); try { await fn(); } catch (e) { setError((e as Error).message); } finally { setBusy(false); } };
  const go = (next: Step) => { setStep(next); setCode(''); if (next === 'done') onDone(); };

  useEffect(() => { if (step === 'mfa-setup' && !setup) run(async () => setSetup(await post('/api/auth/mfa/setup'))); }, [step]); // eslint-disable-line react-hooks/exhaustive-deps

  const login = (e: FormEvent) => { e.preventDefault(); run(async () => go((await post<{ step: Step }>('/api/auth/login', { email, password })).step)); };
  const mfa = (e: FormEvent) => { e.preventDefault(); run(async () => go((await post<{ step: Step }>('/api/auth/mfa', { code })).step)); };

  if (codes) return (
    <RecoveryCodes codes={codes} filename="integrata-recovery-codes.txt">
      <Button small onClick={() => onDone()}>I've saved them — continue</Button>
    </RecoveryCodes>
  );

  return (
    <>
      {error && <Alert kind="error">{error}</Alert>}
      {step === 'password' && (
        <form onSubmit={login}>
          <Field label="Email address"><input type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} required autoFocus={!presetEmail} /></Field>
          <Field label="Password"><input type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required autoFocus={!!presetEmail} /></Field>
          <Button type="submit" busy={busy}>Sign in</Button>
          <div className="link-row small"><Link to="/forgot">Forgot your password?</Link><Link to="/signup">Create an account</Link></div>
        </form>
      )}
      {step === 'mfa' && (
        <form onSubmit={mfa}>
          <p className="muted">{useRecovery ? 'Enter one of your recovery codes.' : 'Enter the 6-digit code from your authenticator app.'}</p>
          {useRecovery
            ? <Field label="Recovery code"><input value={code} onChange={(e) => setCode(e.target.value)} autoComplete="off" autoFocus /></Field>
            : <OtpInput value={code} onChange={setCode} autoFocus />}
          <Button type="submit" busy={busy} disabled={!useRecovery && code.length !== 6}>Continue</Button>
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => { setUseRecovery(!useRecovery); setCode(''); }}>
            {useRecovery ? 'Use the authenticator app' : 'Lost your phone? Use a recovery code'}
          </button>
        </form>
      )}
      {step === 'mfa-setup' && (
        <>
          <Alert kind="info">Your company requires two-step sign-in. Set it up now with an authenticator app.</Alert>
          {setup ? <TwoStepSetup qr={setup.qr} secret={setup.secret} code={code} onCode={setCode} busy={busy}
            onSubmit={() => run(async () => setCodes((await post<{ codes: string[] }>('/api/auth/mfa/enable', { code })).codes))} /> : <Spinner />}
        </>
      )}
    </>
  );
}

/** The account site's own sign-in page. */
export function SignInPage() {
  const [params] = useSearchParams();
  const nav = useNavigate();
  const [checked, setChecked] = useState(false);
  const next = safeNext(params.get('next'));
  useEffect(() => { api('/api/auth/session').then((s) => (s.signedIn && s.step === 'done' ? nav(next, { replace: true }) : setChecked(true))).catch(() => setChecked(true)); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <PublicPage title="Sign in to Integrata" sub="One account for every Integrata product your company uses.">
      {params.get('signedOut') && <Alert kind="success">You are signed out.</Alert>}
      {checked ? <SignInSteps onDone={() => nav(next, { replace: true })} /> : <Spinner />}
    </PublicPage>
  );
}

interface Details {
  uid: string; prompt: 'login' | 'consent'; client: { id: string; name: string };
  user: { name: string; email: string; verified: boolean } | null; companies?: Company[];
}

/** A product sent the person here to sign in (and, with several companies, to choose one). */
export function InteractionPage() {
  const { uid } = useParams();
  const [d, setD] = useState<Details>();
  const [error, setError] = useState<{ message: string; code?: string }>();
  const [busy, setBusy] = useState(false);
  const base = `/interaction/${uid}`;
  const away = (r: { redirect: string }) => { window.location.assign(r.redirect); };
  const fail = (e: unknown) => { setBusy(false); setError({ message: (e as Error).message, code: (e as ApiError).code }); };

  const load = () => api<Details>(`${base}/details`).then((x) => {
    setD(x);
    // Already signed in on the account site: carry on without asking.
    if (x.prompt === 'login' && x.user?.verified) { setBusy(true); post(`${base}/login`).then(away, fail); }
    // Only one company to choose: nothing to ask.
    if (x.prompt === 'consent' && x.user && x.companies?.length === 1) { setBusy(true); post(`${base}/company`, { companyId: x.companies[0].id }).then(away, fail); }
  }, fail);
  useEffect(() => { load(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const finishLogin = () => { setBusy(true); setError(undefined); post(`${base}/login`).then(away, (e) => { fail(e); load(); }); };
  const choose = (companyId: string) => { setBusy(true); post(`${base}/company`, { companyId }).then(away, fail); };
  const cancel = () => post(`${base}/abort`).then(away, fail);

  const product = d?.client.name ?? 'the product';
  if (error?.code === 'INTERACTION_EXPIRED') return <PublicPage title="This sign-in has expired"><Alert kind="warning">{error.message}</Alert></PublicPage>;
  if (!d) return <PublicPage title="Sign in">{error ? <Alert kind="error">{error.message}</Alert> : <Spinner />}</PublicPage>;

  if (d.prompt === 'consent') return (
    <PublicPage title={`Which company for ${product}?`} sub="You can switch company later from the product.">
      {error && <Alert kind="error">{error.message}</Alert>}
      {!d.user ? <SignInSteps onDone={load} /> : busy && !error ? <Spinner /> : (
        <ul className="choice-list">
          {d.companies?.map((c) => (
            <li key={c.id}><button type="button" disabled={busy} onClick={() => choose(c.id)}><span className="strong">{c.name}</span><Badge>{roleLabel(c.role)}</Badge></button></li>
          ))}
        </ul>
      )}
      <div className="btn-row"><Button variant="ghost" small onClick={cancel}>Cancel</Button></div>
    </PublicPage>
  );

  return (
    <PublicPage title={`Sign in to ${product}`} sub="with your Integrata account">
      {error && <Alert kind="error">{error.message}</Alert>}
      {error?.code === 'EMAIL_NOT_VERIFIED' && <ResendVerification />}
      {busy && !error ? <Spinner /> : d.user && !d.user.verified ? (
        <>
          {error?.code !== 'EMAIL_NOT_VERIFIED' && <Alert kind="warning">Confirm your email address first: open the link we emailed to {d.user.email}.</Alert>}
          {error?.code !== 'EMAIL_NOT_VERIFIED' && <ResendVerification />}
          <Button onClick={finishLogin}>I've confirmed it — continue</Button>
        </>
      ) : <SignInSteps onDone={finishLogin} />}
      <div className="btn-row"><Button variant="ghost" small onClick={cancel}>Cancel and go back to {product}</Button></div>
    </PublicPage>
  );
}

export const roleLabel = (r: string) => ({ OWNER: 'Owner', ADMIN: 'Administrator', MEMBER: 'Member' }[r] ?? r);

export function ResendVerification() {
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string>();
  return sent ? <Alert kind="success">We sent you a new link. Open it, then come back here.</Alert> : (
    <>
      {error && <Alert kind="error">{error}</Alert>}
      <Button variant="secondary" small onClick={() => post('/api/auth/verify/resend').then(() => setSent(true), (e) => setError(e.message))}>Send the link again</Button>
    </>
  );
}
