import { type ButtonHTMLAttributes, type ReactNode } from 'react';
/** Dialog with a coloured header, body and optional footer. Escape or a click outside closes it.
 *  Widths: normal 620px, `wide` 900px, `size="xl"` 1180px (comparisons and side-by-side forms). */
export declare function Modal({ title, onClose, children, footer, wide, size }: {
    title: string;
    onClose: () => void;
    children: ReactNode;
    footer?: ReactNode;
    wide?: boolean;
    size?: 'normal' | 'wide' | 'xl';
}): import("react").JSX.Element;
export type AlertKind = 'info' | 'error' | 'success' | 'warning';
export declare function Alert({ kind, children }: {
    kind?: AlertKind;
    children: ReactNode;
}): import("react").JSX.Element;
export declare function Empty({ children }: {
    children: ReactNode;
}): import("react").JSX.Element;
export type BadgeTone = 'neutral' | 'info' | 'success' | 'warning' | 'error' | 'accent';
/** A status badge coloured by meaning, not by status name. */
export declare function Badge({ tone, children }: {
    tone?: BadgeTone;
    children: ReactNode;
}): import("react").JSX.Element;
export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'danger-ghost';
/** Button with the standard variants; `busy` shows a small spinner and disables it. */
export declare function Button({ variant, small, busy, className, children, disabled, type, ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & {
    variant?: ButtonVariant;
    small?: boolean;
    busy?: boolean;
}): import("react").JSX.Element;
export declare const Spinner: ({ small }: {
    small?: boolean;
}) => import("react").JSX.Element;
