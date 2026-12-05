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
    'frame.products': 'Integrata products',
    'frame.current': 'You are here',
    'history.title': 'History',
    'history.empty': 'Nothing yet.',
    'table.empty': 'Nothing here yet',
    'mfa.title': 'Two-factor authentication',
    'mfa.about': 'Protects your account with a code from an authenticator app (Google Authenticator, Microsoft Authenticator, Authy, 1Password…).',
    'mfa.on': 'On',
    'mfa.off': 'Off',
    'mfa.start': 'Set up two-factor authentication',
    'mfa.step1': 'Scan the QR code with your authenticator app.',
    'mfa.step2': 'Can’t scan? Enter this key:',
    'mfa.step3': 'Type the 6-digit code the app shows.',
    'mfa.qrAlt': 'QR code for your authenticator app',
    'mfa.codeLabel': '6-digit code',
    'mfa.turnOn': 'Turn on',
    'mfa.codesSaved': 'Two-factor authentication is on. Save these recovery codes somewhere safe — each can be used once if you lose your phone.',
    'mfa.copy': 'Copy',
    'mfa.download': 'Download',
    'mfa.saved': 'I’ve saved them',
    'mfa.requiredNote': 'Your workspace requires two-factor authentication, so it can’t be turned off. If you lose your phone, use a recovery code or ask an admin to reset it.',
    'mfa.turnOffAsk': 'Turn off…',
    'mfa.turnOff': 'Turn off',
    'mfa.password': 'Password',
    'mfa.cancel': 'Cancel',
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
