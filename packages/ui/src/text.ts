/**
 * Words the kit's own components show (Close, Previous, Next…). English by default; a product plugs in
 * its translator once at start-up with configureUi({ t }) so the kit speaks the same languages it does.
 */
export type Translate = (key: string) => string | undefined;

const EN: Record<string, string> = {
  'common.close': 'Close',
  'common.scrollBack': 'Scroll back',
  'common.scrollMore': 'Scroll for more',
  'common.previous': 'Previous',
  'common.next': 'Next',
  'common.pages': 'Pages',
  'common.of': 'of',
  'frame.openMenu': 'Open menu',
  'frame.closeMenu': 'Close menu',
  'frame.collapse': 'Collapse menu',
  'frame.expand': 'Expand menu',
  'frame.navigation': 'Navigation',
  'history.title': 'History',
  'history.empty': 'Nothing yet.',
  'table.empty': 'Nothing here yet',
};

/** A product's own date writer (e.g. Arabic dates); return undefined to use the kit's. */
export type DateFormatter = (value: string | number | Date, withTime: boolean) => string | undefined;

let translate: Translate | null = null;
let dates: DateFormatter | null = null;

/** Plug in the product's translator and, if it has one, its own date writer. Keys the translator does not know fall
 *  back to the kit's English. */
export function configureUi(opts: { t?: Translate; formatDate?: DateFormatter }) {
  translate = opts.t ?? null;
  dates = opts.formatDate ?? null;
}

/** Used by fmtDate / fmtDateTime. */
export const customDate = (value: string | number | Date, withTime: boolean) => dates?.(value, withTime);

/** Kit text lookup: the product's translation if it has one, otherwise English. */
export function kt(key: string): string {
  const v = translate?.(key);
  return v && v !== key ? v : EN[key] ?? key;
}
