/**
 * Two-factor authentication (authenticator app) for staff, as VendorGate does it: set-up with a QR code, recovery codes shown
 * once, and turning it off with the password and a code. The product supplies the calls; the kit owns the screens.
 */
import { type InputHTMLAttributes, type ReactNode } from 'react';
/** The 6-digit code box (sign-in and set-up). Keeps digits only. */
export declare function OtpInput({ value, onChange, ...rest }: {
    value: string;
    onChange: (v: string) => void;
} & Omit<InputHTMLAttributes<HTMLInputElement>, 'value' | 'onChange'>): import("react").JSX.Element;
/** Set-up step: QR code, the key to type in by hand, and the first code. */
export declare function TwoStepSetup({ qr, secret, code, onCode, onSubmit, busy }: {
    qr: string;
    secret: string;
    code: string;
    onCode: (v: string) => void;
    onSubmit: () => void;
    busy?: boolean;
}): import("react").JSX.Element;
/** The recovery codes, shown once, with Copy and Download; `children` adds the "I've saved them" action. */
export declare function RecoveryCodes({ codes, filename, children }: {
    codes: string[];
    filename?: string;
    children?: ReactNode;
}): import("react").JSX.Element;
export interface TwoStepApi {
    /** Start set-up: a QR code image (data URL) and the key to type in by hand. */
    setup: () => Promise<{
        qr: string;
        secret: string;
    }>;
    /** Finish set-up with the first code; returns the one-time recovery codes. */
    enable: (code: string) => Promise<string[]>;
    disable: (input: {
        password: string;
        code: string;
    }) => Promise<void>;
}
export declare function TwoStepCard({ enabled, required, autoStart, api, onChange }: {
    enabled: boolean;
    required: boolean;
    autoStart?: boolean;
    api: TwoStepApi;
    onChange: () => unknown;
}): import("react").JSX.Element;
