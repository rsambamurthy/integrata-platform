import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
/**
 * Two-factor authentication (authenticator app) for staff, as VendorGate does it: set-up with a QR code, recovery codes shown
 * once, and turning it off with the password and a code. The product supplies the calls; the kit owns the screens.
 */
import { useEffect, useState } from 'react';
import { Alert, Badge, Button } from './ui.js';
import { kt } from './text.js';
/** The 6-digit code box (sign-in and set-up). Keeps digits only. */
export function OtpInput({ value, onChange, ...rest }) {
    return _jsx("input", { className: "otp-input", inputMode: "numeric", autoComplete: "one-time-code", maxLength: 6, placeholder: "\u2022\u2022\u2022\u2022\u2022\u2022", "aria-label": kt('mfa.codeLabel'), ...rest, value: value, onChange: (e) => onChange(e.target.value.replace(/\D/g, '')) });
}
/** Set-up step: QR code, the key to type in by hand, and the first code. */
export function TwoStepSetup({ qr, secret, code, onCode, onSubmit, busy }) {
    return (_jsxs("form", { onSubmit: (e) => { e.preventDefault(); onSubmit(); }, className: "mfa-setup", children: [_jsx("img", { src: qr, alt: kt('mfa.qrAlt'), width: 180, height: 180 }), _jsxs("div", { className: "stack", children: [_jsxs("ol", { className: "small", children: [_jsx("li", { children: kt('mfa.step1') }), _jsxs("li", { children: [kt('mfa.step2'), " ", _jsx("code", { className: "mono break", children: secret })] }), _jsx("li", { children: kt('mfa.step3') })] }), _jsx(OtpInput, { value: code, onChange: onCode, autoFocus: true }), _jsx(Button, { type: "submit", busy: busy, disabled: code.length !== 6, children: kt('mfa.turnOn') })] })] }));
}
/** The recovery codes, shown once, with Copy and Download; `children` adds the "I've saved them" action. */
export function RecoveryCodes({ codes, filename = 'recovery-codes.txt', children }) {
    return (_jsxs(_Fragment, { children: [_jsx(Alert, { kind: "success", children: kt('mfa.codesSaved') }), _jsx("div", { className: "recovery-codes mono", children: codes.map((c) => _jsx("span", { children: c }, c)) }), _jsxs("div", { className: "btn-row", children: [_jsx(Button, { variant: "secondary", small: true, onClick: () => navigator.clipboard?.writeText(codes.join('\n')), children: kt('mfa.copy') }), _jsx("a", { className: "btn btn-secondary btn-sm", download: filename, href: `data:text/plain;charset=utf-8,${encodeURIComponent(codes.join('\n'))}`, children: kt('mfa.download') }), children] })] }));
}
export function TwoStepCard({ enabled, required, autoStart, api, onChange }) {
    const [setup, setSetup] = useState();
    const [code, setCode] = useState('');
    const [codes, setCodes] = useState();
    const [off, setOff] = useState(null);
    const [error, setError] = useState();
    const [busy, setBusy] = useState(false);
    const run = async (fn) => { setError(undefined); setBusy(true); try {
        await fn();
    }
    catch (e) {
        setError(e.message);
    }
    finally {
        setBusy(false);
    } };
    const start = () => run(async () => setSetup(await api.setup()));
    useEffect(() => { if (autoStart && !enabled)
        start(); }, []); // eslint-disable-line react-hooks/exhaustive-deps
    const turnOn = () => { run(async () => { setCodes(await api.enable(code)); setSetup(undefined); setCode(''); }); };
    const turnOff = (e) => { e.preventDefault(); if (off)
        run(async () => { await api.disable(off); setOff(null); await onChange(); }); };
    return (_jsxs("section", { className: "card pad section-card", children: [_jsxs("div", { className: "row-between", children: [_jsx("h3", { children: kt('mfa.title') }), !codes && _jsx(Badge, { tone: enabled ? 'success' : 'neutral', children: kt(enabled ? 'mfa.on' : 'mfa.off') })] }), _jsx("p", { className: "muted small", children: kt('mfa.about') }), error && _jsx(Alert, { kind: "error", children: error }), codes ? (_jsx(RecoveryCodes, { codes: codes, children: _jsx(Button, { small: true, onClick: async () => { setCodes(undefined); await onChange(); }, children: kt('mfa.saved') }) })) : enabled ? (required ? _jsx("p", { className: "small muted", children: kt('mfa.requiredNote') }) : off ? (_jsxs("form", { onSubmit: turnOff, className: "inline-form", children: [_jsx("input", { type: "password", placeholder: kt('mfa.password'), "aria-label": kt('mfa.password'), value: off.password, onChange: (e) => setOff({ ...off, password: e.target.value }), autoComplete: "current-password" }), _jsx("input", { placeholder: kt('mfa.codeLabel'), "aria-label": kt('mfa.codeLabel'), value: off.code, onChange: (e) => setOff({ ...off, code: e.target.value }), inputMode: "numeric" }), _jsx(Button, { type: "submit", variant: "danger", small: true, busy: busy, children: kt('mfa.turnOff') }), _jsx(Button, { variant: "ghost", small: true, onClick: () => setOff(null), children: kt('mfa.cancel') })] })) : _jsx(Button, { variant: "secondary", small: true, onClick: () => setOff({ password: '', code: '' }), children: kt('mfa.turnOffAsk') })) : setup ? (_jsx(TwoStepSetup, { qr: setup.qr, secret: setup.secret, code: code, onCode: setCode, onSubmit: turnOn, busy: busy })) : (_jsx(Button, { small: true, busy: busy, onClick: start, children: kt('mfa.start') }))] }));
}
