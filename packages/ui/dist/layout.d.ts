/** Page building blocks (Integrata Standard §2.4): page header, card, field, field grid, table and stat tiles. */
import { type ReactNode } from 'react';
/** Title, a muted line under it and buttons on the right. */
export declare function PageHeader({ title, sub, actions }: {
    title: ReactNode;
    sub?: ReactNode;
    actions?: ReactNode;
}): import("react").JSX.Element;
/** A white card. With a title (and optional actions) it gets a header row; `pad={false}` for edge-to-edge content such as tables. */
export declare function Card({ title, actions, children, pad, className }: {
    title?: ReactNode;
    actions?: ReactNode;
    children?: ReactNode;
    pad?: boolean;
    className?: string;
}): import("react").JSX.Element;
/**
 * A labelled form field. The label is tied to the control: give the control an id, or let the field add one.
 * `wide` spans the whole grid row; `span` spans that many columns.
 */
export declare function Field({ label, help, error, required, wide, span, children, className }: {
    label: ReactNode;
    help?: ReactNode;
    error?: ReactNode;
    required?: boolean;
    wide?: boolean;
    span?: number;
    children: ReactNode;
    className?: string;
}): import("react").JSX.Element;
/** Fields side by side: automatic columns (min 240px), or a fixed number with `cols`. */
export declare function FieldGrid({ cols, children }: {
    cols?: number;
    children: ReactNode;
}): import("react").JSX.Element;
export interface Column<R> {
    key?: string;
    label: ReactNode;
    render?: (row: R) => ReactNode;
    align?: 'left' | 'right' | 'center';
}
/** A data table. Rows are clickable when `onRowClick` is given; otherwise the table is static. */
export declare function Table<R extends Record<string, any>>({ columns, rows, empty, onRowClick, rowKey, rowClass, compact }: {
    columns: Column<R>[];
    rows: R[] | null | undefined;
    empty?: ReactNode;
    onRowClick?: (row: R) => void;
    rowKey?: string;
    rowClass?: (row: R) => string | undefined;
    compact?: boolean;
}): import("react").JSX.Element;
export type StatTone = 'success' | 'warning' | 'error' | 'info';
/** A number tile. With `onClick` it is a button (e.g. a filter); `active` marks the chosen one. */
export declare function Stat({ label, value, tone, active, onClick, className }: {
    label: ReactNode;
    value: ReactNode;
    tone?: StatTone;
    active?: boolean;
    onClick?: () => void;
    className?: string;
}): import("react").JSX.Element;
/** Stat tiles in a row that fits the screen. */
export declare function StatGrid({ children }: {
    children: ReactNode;
}): import("react").JSX.Element;
