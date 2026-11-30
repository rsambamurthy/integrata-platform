/**
 * Excel import in two goes, for any list: download the template, upload it to check (nothing is saved — rows that
 * would be imported and rows with problems are shown), then import. The product's server answers both with
 * { ready: [...], errors: [{ row, message }], created: [...] }; `send(file, query)` posts the file with the query
 * string (`commit=1` to import, plus any ticked `options`).
 */
import { type ReactNode } from 'react';
export interface ImportResult<R> {
    ready: R[];
    errors: {
        row: number;
        message: string;
    }[];
    created: unknown[];
}
export declare function ExcelImportModal<R extends {
    row: number;
}>({ title, intro, templateHref, send: upload, options, columns, onClose, onDone }: {
    title: string;
    intro: ReactNode;
    /** Link to the empty template. */
    templateHref: string;
    /** Posts the file; `query` is e.g. "commit=1&createParties=1". */
    send: (file: File, query: string) => Promise<ImportResult<R>>;
    /** Tick boxes sent as query flags, e.g. { key: 'createParties', label: 'Create missing parties' }. */
    options?: {
        key: string;
        label: string;
        help?: string;
    }[];
    /** How to show a row that is ready. */
    columns: {
        label: string;
        cell: (r: R) => ReactNode;
    }[];
    onClose: () => void;
    onDone: (created: number) => void;
}): import("react").JSX.Element;
