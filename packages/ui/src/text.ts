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
};

let translate: Translate | null = null;

/** Plug in the product's translator. Keys it does not know fall back to the kit's English. */
export function configureUi(opts: { t?: Translate }) {
  translate = opts.t ?? null;
}

/** Kit text lookup: the product's translation if it has one, otherwise English. */
export function kt(key: string): string {
  const v = translate?.(key);
  return v && v !== key ? v : EN[key] ?? key;
}
