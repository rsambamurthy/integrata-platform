# Rollout

Each step is useful on its own. VendorGate moves first in every step because it is the reference.

## Step 1 — Standard and platform repo
- [x] Write STANDARD.md and GLOSSARY.md (decisions of 30 Nov 2026)
- [x] Tokens file `packages/ui/tokens.css` (VendorGate's values as `--ig-*`)
- [x] CLAUDE.md snippet for product repos
- [x] Create GitHub repo `rsambamurthy/integrata-platform` and push this folder
- [x] Add the snippet to the top of CLAUDE.md in VOB and logistics
- [ ] Save the `integrata-standards` skill so every build session loads it

## Step 2 — `@integrata/ui`
- [x] v0.1: tokens, typefaces, base, `AppFrame`, `NavIcon`, `Modal`, `Alert`, `Empty`, `Badge`, `Button`, `Spinner`, `Pager`,
      `TabStrip`, `applyBranding`, `setProduct`, `configureUi`, `monogram`, `humanize` — CSS extracted from VendorGate
- [x] CSS variables renamed to `--ig-*`; VendorGate keeps its old names as aliases
- [x] VendorGate imports the kit — 30 staff pages, modal, rail and phone drawer identical before/after; 28 browser tests pass
- [x] v0.2: formatters with locale, PageHeader, Card, Field / FieldGrid, Table, Stat / StatGrid, Toast, `HistoryCard`,
      `ExcelImportModal`; form-control, table, card and stat CSS — VendorGate identical on 30 pages (28 browser tests),
      Quayly's cards, fields, tables, stat tiles and toasts now from the kit (62 tests)
- [ ] Later, when a second product needs them: i18n core, `ApprovalTimeline`, `LevelsEditor`, `ModuleSettings`
- [x] Quayly: copied `AppFrame.jsx` / `NavIcon.jsx` and frame / button / alert / modal / tab / badge CSS replaced by the kit;
      alert and button classes renamed by meaning; IBM Plex Sans / Rubik; wide dialogs use `Modal size="xl"` (kit 0.1.1)
- [ ] Decide: Quayly's Business Partners and Pricing groups — keep beside Administration, or move inside it (Standard)
- [ ] Rename on screens: VendorGate "Parties" → Business Partners; VendorGate "Vendors" → Suppliers

## Step 3 — `@integrata/server-kit`
- [ ] Move from VendorGate: app set-up (helmet, no-store, rate limits, CSRF), `HttpError` + error handler,
      sessions + MFA, permissions engine, audit log, pg-boss wrapper, pino logger, mailer, storage drivers,
      `toCsv`, exceljs helpers, `defineModule`, `defineAlgorithm`, AI privacy helpers
- [ ] Add a tenant-context interface that works for both shared-table and schema-per-tenant
- [ ] Quayly adopts: CSRF, staff MFA, zod on routes, pino, pg-boss for its 5 timers, exceljs instead of xlsx,
      versioned migrations, Dockerfile + `/api/health`; remove `autocannon` from runtime dependencies
- [ ] Quayly runs with 2 replicas without duplicate reminders

## Step 4 — `@integrata/api-kit`
- [ ] Move from VendorGate: API keys, Bearer middleware, webhook signer and delivery log
- [ ] Add: event envelope, `X-Integrata-*` headers (VendorGate keeps `X-VendorGate-*` too), Idempotency-Key,
      OpenAPI generation from zod, CI compatibility check
- [ ] VendorGate publishes `/api/v1/openapi.json`
- [ ] Quayly `/api/v1`: freight enquiries, quotations, bookings, shipments, freight invoices; webhooks
- [ ] First link live: VendorGate PO issued → Quayly shipment projection

## Step 5 — Platform layer
- [ ] One sign-in across products (SSO between Integrata products), shared tenants and plans
- [ ] One Razorpay billing service with GST invoices (VendorGate's), used by every product
- [ ] One platform console for Integrata admins
- [ ] Bring ComplyDesk, Creditum, design-studio and the ERP onto the kits
