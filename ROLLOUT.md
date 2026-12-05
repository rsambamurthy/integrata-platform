# Rollout

Each step is useful on its own. VendorGate moves first in every step because it is the reference.

## Step 1 — Standard and platform repo
- [x] Write STANDARD.md and GLOSSARY.md (decisions of 30 Nov 2026)
- [x] Tokens file `packages/ui/tokens.css` (VendorGate's values as `--ig-*`)
- [x] CLAUDE.md snippet for product repos
- [x] Create GitHub repo `rsambamurthy/integrata-platform` and push this folder
- [x] Add the snippet to the top of CLAUDE.md in VOB and logistics
- [x] Save the `integrata-standards` skill so every build session loads it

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
- [x] v0.1 (seeded from VendorGate): pino logger, `HttpError` + error handler + zod `validate`, helmet headers, no-store,
      CSRF guard, `/api/health`, pg-boss jobs, versioned SQL migrations, TOTP, exceljs helpers (.xls / .ods converted
      with LibreOffice), LibreOffice conversion, `toCsv` — 20 tests incl. two instances running 20 jobs exactly once
- [x] `@integrata/ui` 0.3: `TwoStepCard`, `OtpInput` (two-step sign-in screens, CSS from VendorGate)
- [x] Quayly adopts: CSRF (client sends `X-Requested-With`), security headers, pino (56 `console.*` calls), pg-boss for its
      5 timers, exceljs instead of `xlsx`, versioned migrations (`server/migrations/{platform,tenant}`), staff MFA like
      VendorGate (each user; admin can require it and reset it), zod on sign-in, sign-up, users, roles, security and
      mailbox routes, Dockerfile + `/api/health`, `autocannon` in devDependencies
- [x] Quayly runs with 2 instances: migrations once, one `mail.poll` per minute
- [ ] Quayly: zod on the business routes (RFQs, quotations, jobs, rate cards…) route by route
- [x] server-kit 0.2: per-job queue policy (default standard, sweeps singleton), health `info`, error handler translates
      details, maps product errors (`map`) and explains upload errors; ui 0.3.1: `TwoStepSetup`, `RecoveryCodes`,
      VendorGate's wording ("two-factor authentication")
- [x] VendorGate imports the kits instead of its own copies: logger, `HttpError` / `ah`, error handler, security headers,
      no-store, CSRF guard, `/api/health`, pg-boss queue, TOTP, Excel helpers, `toCsv`, LibreOffice; My account and the
      platform console's enrolment use the kit's two-factor pieces — 28 browser tests pass, My account identical
- [ ] Then move sessions, permissions engine, audit log, mailer, storage drivers, `defineModule`, `defineAlgorithm`,
      AI privacy helpers
- [ ] Add a tenant-context interface that works for both shared-table and schema-per-tenant

## Step 4 — `@integrata/api-kit`
- [x] v0.1: API keys (`newApiKey`, `bearerAuth`), envelope and signed `X-Integrata-*` headers (`webhookHeaders`, legacy
      names alongside), `verifyWebhook` (signature + 5-minute window), `postWebhook` with safe addresses (`checkTarget`),
      retry schedule, Idempotency-Key middleware with a store interface, OpenAPI 3.1 from zod and `breakingChanges`,
      money / paging shapes, shared event data contracts (`PurchaseOrderData`, `ShipmentData`)
- [x] server-kit 0.3: the error handler keeps `code` / `details` of any 4xx error (the API kit's ApiError)
- [x] VendorGate: keys and Bearer check from the kit; `X-Integrata-*` headers on its ERP webhooks (with `X-VendorGate-*`);
      Idempotency-Key on `/api/v1` writes; `/api/v1/openapi.json` with a CI check against `docs/openapi.json`;
      Webhooks under Administration → Integrations (events, delivery log, retries, resend, test, receiver's secret)
- [x] Quayly `/api/v1`: expected shipments (`/shipment-projections`), API keys, Idempotency-Key, OpenAPI; inbound
      address for a buyer's VendorGate; Expected shipments screen with "Get freight rates"
- [x] First link live: VendorGate PO issued → Quayly expected shipment → RFQ (tested end to end)
- [x] api-kit 0.2: freight contracts (readiness notice, freight enquiry, quotation, acceptance, BL / AWB, freight invoice),
      `FileData`, `inboundEvents` (the receiving address both products mount), `deliveryOutcome`
- [x] Next links: readiness notice; freight enquiry from VendorGate → Quayly RFQ → quotation back → accepted in VendorGate →
      job in Quayly; BL / AWB back onto VendorGate's order and shipment notice; freight invoice into VendorGate Invoices
- [x] Quayly's own outgoing events (replies over the VendorGate link, delivery log, retries)
- [x] Quayly `/api/v1` for buyers not on VendorGate: keys made for one customer; freight enquiries, quotations, accept,
      bookings, freight invoices (with PDFs), through the same flow as the VendorGate link
- [x] CI: OpenAPI checks on every pull request in both products; server-kit 0.3.1 `integrata-audit` (exceptions with
      reason and end date in `audit-allow.json`)
- [x] Kits and products on zod 4 (server-kit 0.4.0 keeps plain-English messages, api-kit 0.3.0 OpenAPI from
      `z.toJSONSchema`); the zod 3 audit exception is gone

## Step 5 — Platform layer
- [x] One sign-in across products — phase 1 (December 2026):
  - Integrata account service `apps/account` (OpenID Connect provider; companies, people, memberships, sign-up, email
    confirmation, password reset, two-step sign-in a company can require, invitations, roles, audit log). One company per
    customer; a person can belong to several and picks one per product.
  - server-kit 0.5: `integrataSignIn`, `integrataRoutes`, `matchIntegrataUser`, `companyToLink`, `rateLimit`; ui 0.4:
    `PublicPage`.
  - VendorGate and Quayly: "Sign in with Integrata", workspace ↔ company link (Administration → Sign-in / Users),
    passwords for everyone / administrators / nobody, two-step honoured. Checked end to end with all three running
    locally (`apps/account/scripts/three-apps.mjs`).
  - To go live: Railway service + Postgres for `apps/account`, domain `account.integratatech.ai`, product clients in
    `ACCOUNT_CLIENTS`, `INTEGRATA_*` variables in VendorGate and Quayly (needs the product owner's go-ahead).
- [ ] Shared tenants and plans: the company as the customer in every product (phase 2, with billing)
- [ ] One Razorpay billing service with GST invoices (VendorGate's), used by every product
- [ ] One platform console for Integrata admins
- [x] ComplyDesk on the kits (5 Dec 2026): screens on `@integrata/ui` 0.6.1 (its icons moved into the kit), server on
      `@integrata/server-kit` 0.9 (pg-boss jobs, pino, zod 4, CSP, rate limits, staff two-factor, AI privacy mode moved
      from VendorGate), `/api/v1` + webhooks on `@integrata/api-kit`, DPDP export / erasure, Playwright tests
- [ ] Bring Creditum, design-studio and the ERP onto the kits
- [ ] Merge the release branches `ui-complydesk` (ui 0.6.1) and `server-kit-privacy` (server-kit 0.9.0) into main
- [x] `@integrata/compliance-kit` 0.1: dates, rule matching, filing stages and maker-checker moves — ComplyDesk India imports it;
      ComplyDesk UK (`rsambamurthy/complydesk-uk`) is built on it
- [ ] compliance-kit next: obligation sync, reminders digest, buckets, then the shared ComplyDesk screens
