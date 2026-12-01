/**
 * The signed-out page (sign-in, sign-up, password reset, invitations): one centred card on the soft background, with the
 * product's name above the title. Used by the Integrata account service and every product's own sign-in page.
 */
import type { ReactNode } from 'react';
export declare function PublicPage({ brand, title, sub, children, foot, wide }: {
    brand?: ReactNode;
    title: ReactNode;
    sub?: ReactNode;
    children: ReactNode;
    foot?: ReactNode;
    wide?: boolean;
}): import("react").JSX.Element;
