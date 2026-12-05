/**
 * The Integrata app frame (Integrata Standard §2.3), used by every product (same look as Integrata's SmartAppt):
 * a coloured top bar (menu button, logo, workspace chip, actions, user chip) and a white sidebar
 * with single links and collapsible groups. Colours follow the workspace brand (see applyBranding).
 * In Arabic the whole frame mirrors (sidebar on the right) through logical CSS properties.
 */
import { type ReactNode } from 'react';
import { type SwitcherProduct } from './ProductSwitcher.js';
export interface FrameLink {
    to: string;
    label: string;
    icon: string;
    end?: boolean;
    count?: number;
    countLabel?: string;
    tag?: string;
}
export interface FrameGroup {
    key: string;
    label: string;
    icon: string;
    items: FrameLink[];
}
export type FrameEntry = FrameLink | FrameGroup;
export declare function AppFrame({ prefsKey, logoUrl, logo, product, workspace, entries, actions, products, search, user, navLabel, menuLabels, sideFoot, children }: {
    prefsKey: string;
    logoUrl?: string | null;
    /** A logo element instead of a URL (shown inside the white logo tile). */
    logo?: ReactNode;
    product: string;
    /** Shown as the chip next to the logo (workspace or buyer name). */
    workspace: string;
    entries: FrameEntry[];
    /** Icon buttons and switches on the right of the top bar. */
    actions?: ReactNode;
    /** The Integrata products the person can open, for the product switcher on the top bar (none: no switcher). */
    products?: SwitcherProduct[];
    /** A search box next to the workspace chip. */
    search?: ReactNode;
    /** The user chip (avatar, name, role); `to` makes it a link. */
    user: {
        initials: string;
        name: string;
        role?: ReactNode;
        to?: string;
        title?: string;
    };
    navLabel?: string;
    /** Accessible labels for the menu button; default to the kit's text (configureUi). */
    menuLabels?: {
        open: string;
        close: string;
        collapse: string;
        expand: string;
    };
    sideFoot?: ReactNode;
    children: ReactNode;
}): import("react").JSX.Element;
