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
    'history.title': 'History',
    'history.empty': 'Nothing yet.',
    'table.empty': 'Nothing here yet',
};
let translate = null;
let dates = null;
/** Plug in the product's translator and, if it has one, its own date writer. Keys the translator does not know fall
 *  back to the kit's English. */
export function configureUi(opts) {
    translate = opts.t ?? null;
    dates = opts.formatDate ?? null;
}
/** Used by fmtDate / fmtDateTime. */
export const customDate = (value, withTime) => dates?.(value, withTime);
/** Kit text lookup: the product's translation if it has one, otherwise English. */
export function kt(key) {
    const v = translate?.(key);
    return v && v !== key ? v : EN[key] ?? key;
}
