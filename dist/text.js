const EN = {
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
let translate = null;
/** Plug in the product's translator. Keys it does not know fall back to the kit's English. */
export function configureUi(opts) {
    translate = opts.t ?? null;
}
/** Kit text lookup: the product's translation if it has one, otherwise English. */
export function kt(key) {
    const v = translate?.(key);
    return v && v !== key ? v : EN[key] ?? key;
}
