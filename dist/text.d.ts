/**
 * Words the kit's own components show (Close, Previous, Next…). English by default; a product plugs in
 * its translator once at start-up with configureUi({ t }) so the kit speaks the same languages it does.
 */
export type Translate = (key: string) => string | undefined;
/** Plug in the product's translator. Keys it does not know fall back to the kit's English. */
export declare function configureUi(opts: {
    t?: Translate;
}): void;
/** Kit text lookup: the product's translation if it has one, otherwise English. */
export declare function kt(key: string): string;
