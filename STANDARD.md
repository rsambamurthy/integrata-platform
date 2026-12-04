# The Integrata Standard

Version 1.0 · 30 November 2026 · Owner: Sambamurthy (Integratatech.ai Pvt Ltd)

This is how every Integrata product looks, is named, is built and connects. It covers VendorGate, Quayly and
every product after them (ComplyDesk, Creditum, design-studio, the MSME ERP and others).

**VendorGate is the reference implementation.** When this document is silent, do what VendorGate does.
When VendorGate and this document disagree, this document wins and VendorGate is changed.

The one rule behind everything else:

> **Import the standard, never copy it.** Anything two products need lives once, in an `@integrata/*` kit,
> and both import it. Copies drift apart. Quayly's copy of the app frame had already drifted from
> VendorGate's within weeks.

---

## 1. Decisions taken (30 Nov 2026)

| Question | Decision |
|---|---|
| How products share code | **Separate kit packages** (`@integrata/ui`, `@integrata/server-kit`, `@integrata/api-kit`) published from the `integrata-platform` repo and imported by each product repo. Each product stays its own repo and its own deployment. |
| Brand | **One Integrata look with a per-product accent.** Same frame, typography, components and semantic colours everywhere; each product sets only its accent and name. Customer workspaces can still apply their own brand colour and logo. |
| Names | The glossary in `GLOSSARY.md` decides. First decisions: **Business Partners** (screen word) / `party` (code and API word); **Administration** for the settings area; **Supplier** on screens. |

---

## 2. Look and feel (UI/UX)

### 2.1 Use the kit
- Every screen is built from `@integrata/ui`. A product may add components of its own **only** for things
  no other product needs; anything a second product needs moves into the kit first.
- No raw colour values (`#…`, `rgb(…)`) in product CSS or components. Use tokens (`var(--ig-…)`).
- No product-level `.btn`, `.alert`, `.modal`, `.table`, `.badge` CSS. They come from the kit.

### 2.2 Tokens
Defined once in `packages/ui/tokens.css`. Products set only:

```css
:root { --ig-accent: <product accent>; --ig-product: "<Product name>"; }
```

| Token group | Tokens |
|---|---|
| Brand | `--ig-brand` (workspace colour: links, modal headers, focus) with `-600`, `-50`, `-100` shades |
| Frame | `--ig-head` (top bar, Integrata indigo `#312e81`), `--ig-accent` (product accent), `--ig-active`, `--ig-side-*` |
| Ink | `--ig-ink`, `--ig-ink-2`, `--ig-muted`, `--ig-line`, `--ig-line-2`, `--ig-bg`, `--ig-card` |
| Meaning | `--ig-success`, `--ig-warning`, `--ig-error`, `--ig-info`, each with a `-bg` pair |
| Action | `--ig-btn` (primary button), `--ig-focus` |
| Shape | `--ig-radius` (12px), `--ig-shadow` |
| Type | IBM Plex Sans for text, Rubik for headings, IBM Plex Sans Arabic for Arabic — shipped inside the kit; 14px base, 1.5 line height |

Product accents: **VendorGate** `#7a210b` (Integrata maroon, the kit default) · **Quayly** `#0b6efd` (blue) · **ComplyDesk** `#0f766e` (teal) ·
**Creditum** `#7c3aed` (violet). New products pick an accent that is not taken and add it here.

Workspace branding (customer colour and logo) works as VendorGate's `applyBranding` does today: the bar becomes a
darker shade of the customer's colour and the accent becomes the colour itself.

### 2.3 Frame and navigation
- One `AppFrame` from the kit: coloured top bar (menu button, logo, workspace chip, search, actions, user chip)
  and a white sidebar with single links and collapsible groups, rail mode, phone drawer, right-to-left support.
- Sidebar order: **work first** (dashboard, then the product's transactions), **then Reports, then Administration**
  as the last group.
- **Administration** holds everything that is not a transaction: users, roles, configuration, master lists
  (business partners, rate cards, code lists), integrations, billing, audit. Each page is a sidebar item
  in the Administration group, never tabs on one big page.
- A screen that needs a plan feature the workspace does not have is **hidden**, not shown disabled.

### 2.4 Components and their names
Semantic names only, never colour names.

| Component | Variants |
|---|---|
| Button | `primary`, `secondary`, `ghost`, `danger`, `danger-ghost`; size `sm` |
| Alert | `info`, `success`, `warning`, `error` |
| Badge | by status meaning: `neutral`, `info`, `success`, `warning`, `error`, `accent` |
| Modal | `title`, body, `footer`; `wide` |
| Table | server-paged with `Pager`; row click opens the record |
| Field | label, hint, error; `FieldGrid` for forms |
| Others | `PageHeader`, `Card`, `FieldGrid`, `TabStrip`, `Stat` / `StatGrid`, `Empty`, `Spinner`, `Toast`, `ExcelImportModal`, `HistoryCard`. Product-only screens (`ApprovalTimeline`, `LevelsEditor`, `ModuleSettings`) move into the kit when a second product needs them. |

### 2.5 Words on screens
- Plain English, sentence case ("Send quotation", not "Send Quotation").
- Status words come from the glossary list.
- Dates `30 Nov 2026`; money with currency code (`INR 1,25,000` in India; `USD 12,500` elsewhere). Use the kit's
  `formatMoney` / `formatDate`, never `toLocaleString` by hand.
- Languages: English always; Arabic for GCC-facing screens, Traditional Chinese for Hong Kong-facing screens.
  One i18n mechanism from the kit (JSON message files + `t()`), right-to-left handled by the frame.

### 2.6 Roles and permissions
Same model in every product (as VendorGate and Quayly already do):
- Permission codes are `area.action` (`rfqs.edit`, `contracts.manage`). One catalogue per product, in one file,
  shared by server (enforcement) and screens (what to show).
- Roles bundle permissions; a user can hold several roles.
- **Approval authority is not a permission.** Approval levels are assigned to roles, edited with the kit's
  `ApprovalLevelsEditor`.
- A permission belongs to a product feature; without the feature it is hidden and never granted.

---

## 3. Technology

### 3.1 Approved stack

| Layer | Standard |
|---|---|
| Runtime | Node 20+ |
| Language | **TypeScript, `strict: true`**, server and web. Existing JavaScript is converted file by file; new files are `.ts`/`.tsx`. |
| Server | Express 4 through `@integrata/server-kit` |
| Database | PostgreSQL; **Drizzle ORM** with **versioned migrations** (`drizzle-kit generate`), run on deploy; products not on Drizzle yet use the server kit's `runMigrations` (numbered SQL files, recorded per schema) |
| Validation | **zod** on every request body, query and external payload |
| Jobs | **pg-boss** (one job runs once, even with several instances). No `setInterval` for business work. |
| Logs | **pino** (JSON in production), request id on every line |
| Excel | **exceljs**. `xlsx` (SheetJS from npm) is banned. |
| Files | Storage driver from the kit (local, S3, Azure Blob) with virus-scan hook |
| Email | Kit mailer (SMTP / Resend), inbound by IMAP or webhook |
| Web | React 18, Vite, react-router 7, `@integrata/ui` |
| Tests | vitest (server), Playwright (browser). Every change ships with tests. |
| Deploy | Dockerfile, Railway, health check at `/api/health`, works with 2+ replicas |
| AI | Anthropic SDK through the kit's AI helpers (see 5.4) |

### 3.2 Tenancy
- New products: shared tables with a `tenant_id` column on every tenant table, enforced in one data-access layer.
- Quayly keeps its schema-per-tenant model (it is sound). Its tenant context helper moves into server-kit so both
  models use the same `currentTenant()` call.
- Background jobs always run inside one tenant's context.

### 3.3 Plans and features
- One feature list per product (`lib/features.ts` pattern from VendorGate); plans, on-prem licences and workspace
  overrides all resolve through it. Never re-type plan or feature names on the web side.
- Modules that can be sold alone (Contracts, Invoices, Sourcing…) use the kit's `defineModule` configuration layers.

---

## 4. APIs and integration

Every block must be usable from outside, so it can work on its own **and** be joined to the others.

### 4.1 Two kinds of API
| | Internal API | Public API |
|---|---|---|
| Path | `/api/...` | `/api/v1/...` |
| Used by | the product's own screens | ERPs, middleware, other Integrata products, customers |
| Auth | session cookie + CSRF | workspace API key: `Authorization: Bearer <prefix>_…` (`vg_`, `qy_`, `cd_`…); stored as SHA-256; revocable; named |
| Stability | may change with the screens | versioned; breaking changes only in `/v2` |

### 4.2 Public API rules
- Resources are plural nouns in kebab case: `/api/v1/purchase-orders`, `/api/v1/freight-quotations`.
  Actions that are not create/update are sub-resources: `POST /api/v1/purchase-orders/{id}/acceptances`.
- JSON fields in **camelCase**. Status values in **UPPER_SNAKE** from the glossary.
- Dates ISO 8601 in UTC; money as `{ "amount": "12500.00", "currency": "INR" }` (amount as a string).
- Lists: `page` / `pageSize` (default 50, max 200) and `total`; `?since=` for polling changes.
- Writes accept an `Idempotency-Key` header; the same key within 24 hours returns the first result.
- Errors: `{ "error": "Plain sentence", "code": "MACHINE_CODE", "details": [ … at most 20 … ] }` with the right
  HTTP status (VendorGate's current shape).
- Every public API has an **OpenAPI 3.1** file generated from its zod schemas, published at
  `/api/v1/openapi.json`. A change that breaks it fails CI.

### 4.3 Events (webhooks)
- Names: `object.past_tense_verb`, snake case: `purchase_order.accepted`, `shipment.created`,
  `freight_quotation.accepted`.
- One envelope for every product:

```json
{ "id": "evt_…", "event": "shipment.created", "product": "vendorgate", "tenant": "…",
  "occurredAt": "2026-11-30T15:20:00Z", "data": { … } }
```

- Headers: `X-Integrata-Event`, `X-Integrata-Delivery`, `X-Integrata-Timestamp`,
  `X-Integrata-Signature: sha256=<HMAC-SHA256(secret, timestamp + "." + body)>` — VendorGate's current scheme
  under a shared name. VendorGate keeps sending its `X-VendorGate-*` headers alongside until customers have moved.
- Delivery: retried with back-off, delivery log visible under Administration → Integrations, manual resend.
- Event data between products is one zod schema in `@integrata/api-kit` (`contracts.ts`): the sender's tests check it,
  the receiver validates with it. Add optional fields only; anything else is a new event name.
- Receivers check the signature over the raw body and refuse deliveries older than 5 minutes (`verifyWebhook`), and
  apply each `X-Integrata-Delivery` once.
- Outbound addresses (webhooks, connectors): https and public addresses only in production (`checkTarget`).

### 4.4 Joining Integrata products
Products talk to each other **only** through public APIs and events, never by reading each other's database.
First links to build (from the end-to-end journey):

| From | Event / call | To |
|---|---|---|
| VendorGate | `purchase_order.issued` / `.revised`, `shipment.created` → expected shipment (**live**, Quayly Administration → Integrations gives the address and secret; VendorGate Administration → Integrations → Webhooks) | Quayly |
| VendorGate | freight RFQ (FOB) | Quayly `POST /api/v1/freight-enquiries` |
| VendorGate | `shipment.readiness_notified` | Quayly |
| Quayly | `shipment.documents_issued` (BL / AWB) | VendorGate ASN |
| Quayly | `freight_invoice.issued` | VendorGate Invoices (AP) |

---

## 5. Security and privacy baseline

### 5.1 Every product
- Staff sign-in: revocable server-side sessions (random token, SHA-256 in the database). **MFA for staff**
  (TOTP), SSO (SAML / OIDC) and SCIM available on business plans.
- **Sign in with Integrata** in every cloud product: one Integrata account (the account service, `apps/account`) for
  every product. Products use the server kit's `integrataSignIn` / `integrataRoutes` / `matchIntegrataUser` — never their
  own OpenID Connect code. The workspace is linked to the Integrata company by its administrator; people are matched by
  account (`sub`), else once by confirmed email, and are never created by sign-in; passwords can be kept for everyone,
  administrators only, or switched off; a workspace that requires two-step accepts only sign-ins done with two-step
  (`amr`). Off on-prem (no required outbound calls).
- CSRF guard on the internal API; `helmet` headers; `/api` answers `Cache-Control: no-store`.
- Rate limits on sign-in, codes and public endpoints.
- Every CSV goes through the kit's `toCsv` (neutralises formulas); Excel exports write text cells only.
- URLs taken from outside must be http(s). Error responses list at most 20 problems.
- Secrets (API keys, mailbox passwords, connector credentials) are encrypted at rest and never returned to screens.
- Someone without access to a record gets **404**, not 403 — no hint that it exists.
- `npm audit` clean of high/critical issues before each release.

### 5.2 Data
- Audit log for every change a person makes (who, what, before/after).
- Personal data export and erasure (DPDP Act).

### 5.3 Backups (decided 4 Dec 2026)
Every product's database is backed up — the product that owns the data owns its backups. When data moves to another
product (Gold's accounting to Integrata Ledger), both keep their own: the receiving product from the day it is
deployed, the sending one for everything it still holds.
- **Automatic**: a daily and a weekly backup of every production database (on Railway: the database service's backup
  schedules, daily + weekly).
- **Before risky changes**: a backup taken by hand, and named for the change, before a schema change on live data or a
  data migration between products.
- **No database goes live without a schedule.** The deploy checklist of every product asks for it, and a new product's
  first deploy sets it.
- **Restore is tested**: at least once a quarter, restore the latest backup into a scratch database and run the
  product's health check against it; record the date in the product's README.

### 5.4 AI
- Send the AI the least it needs. Where the task allows, use VendorGate's privacy mode: names and identifiers
  replaced with placeholders (`pseudonymise`), a `leaks()` check before sending, values put back locally.
- Keep "what the AI saw" with the record.
- AI is always optional: every AI feature has a rules-based fallback and a workspace switch.

---

## 6. Configurable algorithms
Any rule set a product runs on its own (ranking, risk, matching, touchless approval, margin advice) is defined with
the kit's `defineAlgorithm`: parameters and rules are settings, not code; the definition generates its own
documentation; changes are audited. (Product owner's standing rule.)

---

## 7. How the standard is kept

1. **Kits**: `@integrata/ui`, `@integrata/server-kit`, `@integrata/api-kit` in `integrata-platform`, versioned
   with semver and a changelog.
2. **Each product's CLAUDE.md** starts with the block in `templates/CLAUDE.snippet.md`, so every build session
   reads this standard first.
3. **The `integrata-standards` skill** carries the same rules into every Claude session.
4. **CI in every product repo** runs the kit's checks: typecheck, tests, banned packages, raw colours,
   OpenAPI compatibility, `npm audit`.
5. **Kit-first rule**: a need that a second product will have goes into the kit first, then gets used.
   The product owner approves kit changes.
6. Allowed exceptions are written in the product's CLAUDE.md under "Differences from the Integrata Standard",
   with the reason.
