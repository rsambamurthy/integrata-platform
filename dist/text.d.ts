/**
 * Words the kit's own components show (Close, Previous, Next…). English by default; a product plugs in
 * its translator once at start-up with configureUi({ t }) so the kit speaks the same languages it does.
 */
export type Translate = (key: string) => string | undefined;
/** A product's own date writer (e.g. Arabic dates); return undefined to use the kit's. */
export type DateFormatter = (value: string | number | Date, withTime: boolean) => string | undefined;
/** Plug in the product's translator and, if it has one, its own date writer. Keys the translator does not know fall
 *  back to the kit's English. */
export declare function configureUi(opts: {
    t?: Translate;
    formatDate?: DateFormatter;
}): void;
/** Used by fmtDate / fmtDateTime. */
export declare const customDate: (value: string | number | Date, withTime: boolean) => string | undefined;
/** Kit text lookup: the product's translation if it has one, otherwise English. */
export declare function kt(key: string): string;
