# @integrata/ui

The Integrata UI kit — one copy of the look for every Integratatech.ai product (Integrata Standard §2).

| Export | What |
|---|---|
| `@integrata/ui/styles.css` | tokens (`--ig-*`), typefaces (IBM Plex Sans, IBM Plex Sans Arabic, Rubik), base, frame, buttons, alerts, modal, tabs, pager, badges, spinner |
| `AppFrame`, `NavIcon`, `ICONS` | coloured top bar + white grouped sidebar, rail mode, phone drawer, RTL |
| `Modal`, `Alert`, `Empty`, `Badge`, `Button`, `Spinner`, `Pager`, `TabStrip` | shared components |
| `applyBranding`, `setProduct` | workspace colour / product accent |
| `configureUi({ t })`, `kt` | plug in the product's translator for the kit's own words |
| `monogram`, `humanize` | small formatters |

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

## Release

Source is in `src/` and `styles/`; `dist/` is built with `npm run build` and committed. A release is the folder
split onto its own commit (`scripts/release-ui.sh`), pushed to the `ui-release` branch and tagged `ui-vX.Y.Z`.
Products pin the release commit in the codeload URL above, so they install it without the rest of the repo or a
registry login, and the version can never move under them.

| Version | Release commit | Notes |
|---|---|---|
| 0.1.0 | `1cef2b6` | first extraction from VendorGate |
| 0.1.1 | see `ui-release` branch | `Modal size="xl"`, `.modal-body` moved into the kit, modal title colour |

## Next (v0.2)
Formatters with locale (dates, money with Indian grouping), i18n core, Field / FieldGrid, Table, Stat, Toast,
ExcelImportModal, HistoryCard, ApprovalTimeline, ApprovalLevelsEditor, ModuleSettings.
