/**
 * Two-factor authentication (authenticator app) for staff, as VendorGate does it: set-up with a QR code, recovery codes shown
 * once, and turning it off with the password and a code. The product supplies the calls; the kit owns the screens.
 */
import { useEffect, useState, type FormEvent, type InputHTMLAttributes, type ReactNode } from 'react';
import { Alert, Badge, Button } from './ui.js';
import { kt } from './text.js';

/** The 6-digit code box (sign-in and set-up). Keeps digits only. */
export function OtpInput({ value, onChange, ...rest }: { value: string; onChange: (v: string) => void } & Omit<InputHTMLAttributes<HTMLInputElement>, 'value' | 'onChange'>) {
  return <input className="otp-input" inputMode="numeric" autoComplete="one-time-code" maxLength={6} placeholder="••••••"
    aria-label={kt('mfa.codeLabel')} {...rest} value={value} onChange={(e) => onChange(e.target.value.replace(/\D/g, ''))} />;
}

/** Set-up step: QR code, the key to type in by hand, and the first code. */
export function TwoStepSetup({ qr, secret, code, onCode, onSubmit, busy }: { qr: string; secret: string; code: string; onCode: (v: string) => void; onSubmit: () => void; busy?: boolean }) {
  return (
    <form onSubmit={(e) => { e.preventDefault(); onSubmit(); }} className="mfa-setup">
      <img src={qr} alt={kt('mfa.qrAlt')} width={180} height={180} />
      <div className="stack">
        <ol className="small">
          <li>{kt('mfa.step1')}</li>
          <li>{kt('mfa.step2')} <code className="mono break">{secret}</code></li>
          <li>{kt('mfa.step3')}</li>
        </ol>
        <OtpInput value={code} onChange={onCode} autoFocus />
        <Button type="submit" busy={busy} disabled={code.length !== 6}>{kt('mfa.turnOn')}</Button>
      </div>
    </form>
  );
}

/** The recovery codes, shown once, with Copy and Download; `children` adds the "I've saved them" action. */
export function RecoveryCodes({ codes, filename = 'recovery-codes.txt', children }: { codes: string[]; filename?: string; children?: ReactNode }) {
  return (
    <>
      <Alert kind="success">{kt('mfa.codesSaved')}</Alert>
      <div className="recovery-codes mono">{codes.map((c) => <span key={c}>{c}</span>)}</div>
      <div className="btn-row">
        <Button variant="secondary" small onClick={() => navigator.clipboard?.writeText(codes.join('\n'))}>{kt('mfa.copy')}</Button>
        <a className="btn btn-secondary btn-sm" download={filename} href={`data:text/plain;charset=utf-8,${encodeURIComponent(codes.join('\n'))}`}>{kt('mfa.download')}</a>
        {children}
      </div>
    </>
  );
}

export interface TwoStepApi {
  /** Start set-up: a QR code image (data URL) and the key to type in by hand. */
  setup: () => Promise<{ qr: string; secret: string }>;
  /** Finish set-up with the first code; returns the one-time recovery codes. */
  enable: (code: string) => Promise<string[]>;
  disable: (input: { password: string; code: string }) => Promise<void>;
}

export function TwoStepCard({ enabled, required, autoStart, api, onChange }: {
  enabled: boolean; required: boolean; autoStart?: boolean; api: TwoStepApi; onChange: () => unknown;
}) {
  const [setup, setSetup] = useState<{ qr: string; secret: string }>();
  const [code, setCode] = useState('');
  const [codes, setCodes] = useState<string[]>();
  const [off, setOff] = useState<{ password: string; code: string } | null>(null);
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);
  const run = async (fn: () => Promise<void>) => { setError(undefined); setBusy(true); try { await fn(); } catch (e) { setError((e as Error).message); } finally { setBusy(false); } };
  const start = () => run(async () => setSetup(await api.setup()));
  useEffect(() => { if (autoStart && !enabled) start(); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const turnOn = () => { run(async () => { setCodes(await api.enable(code)); setSetup(undefined); setCode(''); }); };
  const turnOff = (e: FormEvent) => { e.preventDefault(); if (off) run(async () => { await api.disable(off); setOff(null); await onChange(); }); };

  return (
    <section className="card pad section-card">
      <div className="row-between"><h3>{kt('mfa.title')}</h3>{!codes && <Badge tone={enabled ? 'success' : 'neutral'}>{kt(enabled ? 'mfa.on' : 'mfa.off')}</Badge>}</div>
      <p className="muted small">{kt('mfa.about')}</p>
      {error && <Alert kind="error">{error}</Alert>}
      {codes ? (
        <RecoveryCodes codes={codes}>
          <Button small onClick={async () => { setCodes(undefined); await onChange(); }}>{kt('mfa.saved')}</Button>
        </RecoveryCodes>
      ) : enabled ? (
        required ? <p className="small muted">{kt('mfa.requiredNote')}</p> : off ? (
          <form onSubmit={turnOff} className="inline-form">
            <input type="password" placeholder={kt('mfa.password')} aria-label={kt('mfa.password')} value={off.password} onChange={(e) => setOff({ ...off, password: e.target.value })} autoComplete="current-password" />
            <input placeholder={kt('mfa.codeLabel')} aria-label={kt('mfa.codeLabel')} value={off.code} onChange={(e) => setOff({ ...off, code: e.target.value })} inputMode="numeric" />
            <Button type="submit" variant="danger" small busy={busy}>{kt('mfa.turnOff')}</Button>
            <Button variant="ghost" small onClick={() => setOff(null)}>{kt('mfa.cancel')}</Button>
          </form>
        ) : <Button variant="secondary" small onClick={() => setOff({ password: '', code: '' })}>{kt('mfa.turnOffAsk')}</Button>
      ) : setup ? (
        <TwoStepSetup qr={setup.qr} secret={setup.secret} code={code} onCode={setCode} onSubmit={turnOn} busy={busy} />
      ) : (
        <Button small busy={busy} onClick={start}>{kt('mfa.start')}</Button>
      )}
    </section>
  );
}
