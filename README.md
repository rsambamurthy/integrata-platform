# @integrata/ui

The Integrata UI kit — one copy of the look for every Integratatech.ai product (Integrata Standard §2).

| Export | What |
|---|---|
| `@integrata/ui/styles.css` | tokens (`--ig-*`), typefaces (IBM Plex Sans, IBM Plex Sans Arabic, Rubik), base, frame, buttons, alerts, modal, tabs, pager, badges, spinner |
| `AppFrame`, `NavIcon`, `ICONS` | coloured top bar + white grouped sidebar, rail mode, phone drawer, RTL |
| `Modal`, `Alert`, `Empty`, `Badge`, `Button`, `Spinner`, `Pager`, `TabStrip` | shared components |
| `applyBranding`, `setProduct` | workspace colour / product accent |
| `configureUi({ t, formatDate })`, `kt` | plug in the product's translator (and own date writer, e.g. Arabic) |
| `PageHeader`, `Card`, `Field`, `FieldGrid`, `Table`, `Stat`, `StatGrid` | page building blocks (0.2) |
| `ToastProvider`, `useToast`, `HistoryCard`, `ExcelImportModal` | notifications, record history, two-step Excel import (0.2) |
| `TwoStepCard`, `TwoStepSetup`, `RecoveryCodes`, `OtpInput` | two-factor authentication: the My account card (set-up with QR code, recovery codes, turn off) and its pieces for an enrolment page; the 6-digit code box (0.3) |
| `setLocale`, `num`, `money`, `moneyShort`, `fmtDate`, `fmtDateTime`, `fmtSize`, `monogram`, `humanize` | numbers, money and dates in the workspace's locale (0.2) |

## Use in a product

```bash
npm install "@integrata/ui@https://codeload.github.com/rsambamurthy/integrata-platform/tar.gz/<release commit>"
```

```ts
// main entry, before the product's own CSS
import '@integrata/ui/styles.css';
import './styles.css';
import { configureUi, setProduct } from '@integrata/ui';
setProduct('quayly');            // product accent
configureUi({ t: myTranslate }); // optional
```

Product CSS uses the `--ig-*` tokens and never redefines `.btn`, `.alert`, `.modal`, `.tabs`, `.badge` or `.af-*`.

## Signed-out pages (0.4)

`PublicPage` (brand, title, sub line, one centred card, foot links) for sign-in, sign-up, password reset and invitations,
and `.choice-list` for picking one of a few options (e.g. the company). Used by the Integrata account service; products'
own sign-in pages move to it.

## Release

Source is in `src/` and `styles/`; `dist/` is built with `npm run build` and committed. A release is the folder
split onto its own commit (`scripts/release-ui.sh`), pushed to the `ui-release` branch and tagged `ui-vX.Y.Z`.
Products pin the release commit in the codeload URL above, so they install it without the rest of the repo or a
registry login, and the version can never move under them.

| Version | Release commit | Notes |
|---|---|---|
| 0.1.0 | `1cef2b6` | first extraction from VendorGate |
| 0.1.1 | `8b8ea3e` | `Modal size="xl"`, `.modal-body` moved into the kit, modal title colour |
| 0.2.0 | see `ui-release` branch | page header, card, field, table, stat, toast, history card, Excel import, formatters; form controls and tables CSS |

## Stays in the product until a second product needs it
`ApprovalTimeline`, `LevelsEditor`, `ModuleSettings` (VendorGate) and Quayly's own approval levels: today each is used by
one product only and depends on that product's data. They move into the kit the first time a second product needs the
same screen (Integrata Standard: a need a second product has goes into a kit first).

## Next
An i18n core (one `t()` with plural rules and right-to-left) once a second product has screens in another language.

## Roles (0.5.0)

`RoleCard`, `PermissionPicker` (grouped, ticking adds what a permission `requires`), `RolePicker` (several roles per
person) and `togglePermission` — the Roles screen every product shares. The catalogue comes from the product's API
(server kit `definePermissions`). Styles: `@integrata/ui/roles.css` (namespaced `ig-…`, works without the rest of the
kit's stylesheet, so products not yet on it can use these screens).

## Stat tiles on their own (0.5.1)

`Stat` / `StatGrid` are styled by `@integrata/ui/stats.css`: `.stat*` classes only, with a fallback for every token, so
a product not yet on the kit's stylesheet (SmartAppt Gold's web app) can load it alone. The full `styles.css` imports it.

## Product switcher (0.6.0)

`<AppFrame products={[…]}>` puts the product switcher on the top bar: a button that lists the Integrata products the
person can open, the current one marked (`ProductSwitcher`, `SwitcherProduct { key, name, note?, href?, current?, icon? }`).
With one product or none it is not shown. Icons `apps` and `ledger` were added.
