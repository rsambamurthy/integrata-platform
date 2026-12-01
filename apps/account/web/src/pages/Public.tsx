/** Signed-out pages: create an account, confirm the email address, forgotten password, invitations. */
import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Alert, Button, Field, FieldGrid, PublicPage, Spinner } from '@integrata/ui';
import { ApiError, api, post } from '../api';
import { SignInSteps, roleLabel } from './SignIn';

const useForm = () => {
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);
  const run = (fn: () => Promise<void>) => async (e?: FormEvent) => {
    e?.preventDefault(); setError(undefined); setBusy(true);
    try { await fn(); } catch (x) { setError((x as Error).message); } finally { setBusy(false); }
  };
  return { error, busy, run };
};

const PASSWORD_HELP = 'At least 10 characters, with letters and numbers.';

export function SignUpPage() {
  const nav = useNavigate();
  const f = useForm();
  const [v, setV] = useState({ companyName: '', country: 'IN', name: '', email: '', password: '' });
  const set = (k: keyof typeof v) => (e: { target: { value: string } }) => setV({ ...v, [k]: e.target.value });
  return (
    <PublicPage title="Create your Integrata account" sub="For your company and everyone who works with you. You can add people later." wide
      foot={<>Already have an account? <Link to="/signin">Sign in</Link></>}>
      {f.error && <Alert kind="error">{f.error}</Alert>}
      <form onSubmit={f.run(async () => { await post('/api/auth/signup', v); nav('/account?welcome=1'); })}>
        <FieldGrid cols={2}>
          <Field label="Company name" required span={2}><input value={v.companyName} onChange={set('companyName')} autoComplete="organization" required autoFocus /></Field>
          <Field label="Country" help="Two-letter code, e.g. IN, AE, HK"><input value={v.country} onChange={set('country')} maxLength={2} /></Field>
          <Field label="Your name" required><input value={v.name} onChange={set('name')} autoComplete="name" required /></Field>
          <Field label="Work email" required span={2}><input type="email" value={v.email} onChange={set('email')} autoComplete="email" required /></Field>
          <Field label="Password" required help={PASSWORD_HELP} span={2}><input type="password" value={v.password} onChange={set('password')} autoComplete="new-password" required /></Field>
        </FieldGrid>
        <Button type="submit" busy={f.busy}>Create account</Button>
      </form>
    </PublicPage>
  );
}

export function VerifyPage() {
  const { token } = useParams();
  const [state, setState] = useState<'busy' | 'ok' | string>('busy');
  useEffect(() => { post('/api/auth/verify', { token }).then(() => setState('ok'), (e) => setState(e.message)); }, [token]);
  return (
    <PublicPage title="Confirm your email address">
      {state === 'busy' ? <Spinner /> : state === 'ok'
        ? <><Alert kind="success">Thank you — your email address is confirmed.</Alert><Link className="btn btn-primary" to="/account">Go to my account</Link></>
        : <Alert kind="error">{state}</Alert>}
    </PublicPage>
  );
}

export function ForgotPage() {
  const f = useForm();
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  return (
    <PublicPage title="Forgot your password?" sub="We'll email you a link to choose a new one." foot={<Link to="/signin">Back to sign in</Link>}>
      {f.error && <Alert kind="error">{f.error}</Alert>}
      {sent ? <Alert kind="success">If {email} has an Integrata account, a link is on its way. It works for one hour.</Alert> : (
        <form onSubmit={f.run(async () => { await post('/api/auth/forgot', { email }); setSent(true); })}>
          <Field label="Email address"><input type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="username" required autoFocus /></Field>
          <Button type="submit" busy={f.busy}>Send the link</Button>
        </form>
      )}
    </PublicPage>
  );
}

export function ResetPage() {
  const { token } = useParams();
  const nav = useNavigate();
  const f = useForm();
  const [password, setPassword] = useState('');
  return (
    <PublicPage title="Choose a new password" sub="You'll be signed out everywhere else.">
      {f.error && <Alert kind="error">{f.error}</Alert>}
      <form onSubmit={f.run(async () => {
        const r = await post<{ step: string }>('/api/auth/reset', { token, password });
        nav(r.step === 'done' ? '/account' : '/signin', { replace: true });
      })}>
        <Field label="New password" help={PASSWORD_HELP}><input type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="new-password" required autoFocus /></Field>
        <Button type="submit" busy={f.busy}>Save password</Button>
      </form>
    </PublicPage>
  );
}

interface InviteInfo { company: string; email: string; role: string; hasAccount: boolean; signedInAs: string | null }

export function InvitePage() {
  const { token } = useParams();
  const nav = useNavigate();
  const f = useForm();
  const [info, setInfo] = useState<InviteInfo>();
  const [loadError, setLoadError] = useState<string>();
  const [v, setV] = useState({ name: '', password: '' });
  const load = () => api<InviteInfo>(`/api/auth/invite/${token}`).then(setInfo, (e) => setLoadError(e.message));
  useEffect(() => { load(); }, [token]); // eslint-disable-line react-hooks/exhaustive-deps
  const accept = (body: object = {}) => f.run(async () => { await post(`/api/auth/invite/${token}/accept`, body); nav('/account', { replace: true }); });

  if (loadError) return <PublicPage title="Invitation"><Alert kind="error">{loadError}</Alert></PublicPage>;
  if (!info) return <PublicPage title="Invitation"><Spinner /></PublicPage>;
  return (
    <PublicPage title={`Join ${info.company}`} sub={`You're invited as ${roleLabel(info.role).toLowerCase()} with ${info.email}.`}>
      {f.error && <Alert kind="error">{f.error}</Alert>}
      {info.signedInAs === info.email ? <Button busy={f.busy} onClick={() => accept()()}>Join {info.company}</Button>
        : info.signedInAs ? <Alert kind="warning">You're signed in as {info.signedInAs}. Sign out first, then open this link again.</Alert>
        : info.hasAccount ? <><p className="muted">Sign in with {info.email} to accept.</p><SignInSteps email={info.email} onDone={load} /></>
        : (
          <form onSubmit={accept(v)}>
            <Field label="Your name" required><input value={v.name} onChange={(e) => setV({ ...v, name: e.target.value })} autoComplete="name" required autoFocus /></Field>
            <Field label="Choose a password" required help={PASSWORD_HELP}><input type="password" value={v.password} onChange={(e) => setV({ ...v, password: e.target.value })} autoComplete="new-password" required /></Field>
            <Button type="submit" busy={f.busy}>Create account and join</Button>
          </form>
        )}
    </PublicPage>
  );
}

export const isSignedOut = (e: unknown) => e instanceof ApiError && e.status === 401;
