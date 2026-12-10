# @integrata/server-kit

Server set-up shared by every Integratatech.ai product (Integrata Standard §4–5). Seeded from VendorGate's code;
Quayly is the first product to import it.

| Export | What |
|---|---|
| `logger`, `createLogger` | pino logs (JSON in production, `LOG_LEVEL`) |
| `HttpError`, `ah`, `validate`, `body`, `errorHandler` | errors as `{ error, details (max 20), code }`; zod checks; generic 500 |
| `securityHeaders`, `noStore`, `csrfGuard`, `healthHandler` | helmet + Permissions-Policy, `no-store` on `/api`, CSRF (writes need `X-Requested-With`; `/v1/` and listed paths exempt), `/api/health` |
| `createJobs` | pg-boss: `defineJob`, `schedule` (cron, Asia/Kolkata), `enqueue`; each job runs once across replicas; runs inline when off (tests) |
| `runMigrations`, `migrationFiles` | versioned SQL files `001_what.sql`, each run once and recorded in `schema_migrations` (per schema), advisory-locked, refuses edited files |
| `newTotp`, `verifyTotp` | two-step sign-in (TOTP) with QR code |
| `readWorkbook`, `rowsAsObjects`, `sheetsAsCsv`, `writeWorkbook`, `sheetTemplate`, `readSheet`, `parseCsv`, `sheetFormat`, `colName`, `cellValue` | Excel with exceljs (never `xlsx`); `.xls` / `.ods` converted to `.xlsx` first |
| `convert`, `toPdf`, `officeAvailable` | headless LibreOffice (optional: install `libreoffice-calc-nogui` / `-writer-nogui` in the image) |
| `toCsv` | CSV that neutralises formulas |
| `z` | zod, so products use the kit's version |

## Use in a product

```bash
npm install "@integrata/server-kit@https://codeload.github.com/rsambamurthy/integrata-platform/tar.gz/<release commit>"
```

```js
import express from 'express';
import { securityHeaders, noStore, csrfGuard, healthHandler, errorHandler, logger, createJobs } from '@integrata/server-kit';
const app = express();
app.use(securityHeaders());
app.get('/api/health', healthHandler({ check: () => pool.query('SELECT 1') }));
app.use('/api', noStore, csrfGuard({ exempt: (p) => p === '/billing/webhook' }));
// … routes …
app.use(errorHandler({ logger }));
```

The browser sends `X-Requested-With: fetch` on every call (one API helper). Background work goes through
`createJobs` — never `setInterval` — so two instances never send the same reminder twice.

## Release

Build (`npm run build`), commit `dist/`, then from the repo root:
`git subtree split --prefix packages/server-kit -b sk && git push origin sk:refs/heads/server-kit-release` and pin the
commit in the products.

Tests: `npm test` (needs Postgres for the jobs and migration tests: `KIT_TEST_DATABASE_URL`).

## `integrata-audit` (CI)

`npx integrata-audit` runs `npm audit` on production dependencies and fails on high or critical advisories, except those
listed in `audit-allow.json` at the repo root, each with `id`, `package`, `reason` and `until` (YYYY-MM-DD). An exception
past its date fails the run, so it is looked at again.

## zod 4 (0.4)

The kit uses zod 4 and re-exports it (`z`). Products must use the same major version so there is one copy, which keeps
`instanceof ZodError` and the shared messages working. When the kit loads, it installs plain-English validation messages
(`plainMessage`): "Required", "String must contain at least 2 character(s)" and so on, the wording products already used.
A message written in a schema always wins.

## Sign in with Integrata and rate limits (0.5)

- `integrataSignIn({ issuer, clientId, clientSecret, redirectUri, postLogoutRedirectUri })` — the product side of the
  Integrata account service (`apps/account`): `start({ next, switchCompany })` gives the address to send the browser to and
  a sealed `pending` value for a short cookie (`PENDING_COOKIE`); `finish(callbackUrl, pending)` checks state, nonce, PKCE
  and the ID token and returns `{ sub, email, emailVerified, name, org: { id, name, role }, amr, idToken, next }`;
  `logoutUrl({ idToken })` signs out of Integrata too. Errors are `IntegrataSignInError` (401, plain English).
  Tested end to end by the account service's tests (`apps/account/server/tests/oidc.test.ts`).
- `matchIntegrataUser(who, hooks)` (0.5.1) — the same rules in every product for who may sign in: workspace by company,
  user by account, else once by confirmed email (never taking over another account's user), nobody created, disabled
  refused, two-step required when the workspace requires it (`usedTwoStep`). `companyToLink(who)` — only owners and
  administrators of the Integrata company link a workspace.
- `integrataRoutes(options)` (0.5.2) — the routes every product mounts at `/api/auth/integrata` (`/info`, `/start`,
  `/link`, `/callback`); the product supplies its session, who may link and how. Needs cookie-parser.
- `rateLimit({ windowMs, max, key })` (429 + Retry-After, code `RATE_LIMITED`) and `failureLimit()` (counts failures
  only) — in memory, per instance; lifted from Quayly.

- `calendarDay(timeZone, at?)` (0.5.5) — the calendar day in a time zone (`year`, `month`, `day`, `iso`, `lastOfMonth`,
  and `date` = UTC midnight, the value a SQL DATE column holds); `addDays(date, n)`. Use it in scheduled jobs: the
  server clock is UTC, so a job at 00:05 IST runs at 18:35 UTC the day before. Schedules (`createJobs`) are in
  `Asia/Kolkata` unless `tz` says otherwise.

- `definePermissions({ groups, roles })` (0.6.0) — the one permission model (STANDARD.md 2.6): `area.action` codes in
  groups, `requires` (added by `normalise`), `feature` (hidden and never granted without it: `visible`, `effective`),
  built-in roles (`roleDefaults`, `rolesFor`), and `require(getPermissions, codes, { anyOf })` as the route guard
  (401 without permissions, 403 `PERMISSION_DENIED`). Pure data + functions: screens get the catalogue from the API.

- `newTenantAlert(...)` / `platformAlertRecipients()` (0.7.0) — the email to the platform owner when a tenant signs up
- `secretBox(key, previous?)` (0.8.0) — AES-256-GCM for secrets kept in a database (API keys of other systems, credentials), VendorGate's format, key rotation; `SECRETS_KEY` from `openssl rand -base64 32`
  (subject, plain text in IST, console link); recipients from `PLATFORM_ALERT_EMAILS`. Products send it with their own
  mailer and never let it fail a sign-up.

## CommonJS products (0.5.4)

The kit is ESM. A CommonJS product (e.g. SmartAppt Gold) loads it with `require()` on Node 20.19+ / 22.12+
(`require(esm)`); the package's `exports` carry a `default` condition for that. TypeScript: `"module": "nodenext"`.

## AI privacy mode (0.9.0)

`identifiers(...values)`, `leaks(payload, ids)`, `pseudonymise(text, ids, tokens?)`, `reidentify(text, tokens)` —
VendorGate's privacy mode (Integrata Standard §5.4) in one copy: names and numbers swapped for `[VALUE-n]` before text
goes to an AI provider, a guard that refuses to send when an identifying value is still there, and the values put back
in the answer. ComplyDesk's meeting drafting uses it; VendorGate moves its copy to the kit next.

## File storage (0.10.0)

VendorGate's storage moved here, so every product (and the Integrata Documents service) stores files one way.

```ts
import { createStorage, storageConfigFromEnv, storageEnvShape, PDF, DOCX } from '@integrata/server-kit';
const env = z.object({ ...storageEnvShape(), UPLOAD_DIR: z.string().default('./uploads') }).parse(process.env);
const storage = await createStorage(storageConfigFromEnv(env, { localDir: env.UPLOAD_DIR }));
const stored = await storage.storeUpload(tenantId, `contracts/${id}`, req.file, { types: [PDF, DOCX] }); // save on the row
await storage.sendStoredFile(res, row);                                                                // open it later
```

| Piece | What |
|---|---|
| `createStorage(config)` | `storeUpload`, `checkUpload` (check only, for callers with their own key), `readForDownload`, `readBytes`, `removeStored`, `sendStoredFile`, `driverFor`, `status`, `check` |
| Drivers | `local` (development, on-premises), `s3` (AWS, Railway buckets, R2, MinIO, Wasabi), `azure` (Blob). Each row remembers its driver, so files stored locally before a move to the cloud still open. Cloud SDKs are optional peer dependencies, loaded only when chosen |
| Checks on every upload | real type from the bytes (`sniffType`: PDF, PNG, JPG, WebP, HEIC, Word .docx, Excel .xlsx; CSV for a `.csv` name with plain text; macro Office files refused), PDFs with scripts refused, `maxBytes` (413 `TOO_LARGE`), clean file name (`cleanFileName`: no folders, control characters or leading dots; `unicodeNames` keeps letters of any language), SHA-256 |
| Virus scan | `SCAN_PROVIDER=clamav`: `scan: 'inline'` (default) refuses infected files (400 `INFECTED`, 503 `SCAN_UNAVAILABLE` when clamd is down); `scan: 'later'` stores as `PENDING` for a job to run `scanBuffer` |
| Reading | cloud: a signed link, 60 seconds unless `expiresInSeconds`, served with the stored type, `inline` or `attachment`; local: streamed in a sandbox (`nosniff`, CSP `sandbox`); a missing local file is 404 `NOT_FOUND` |
| Settings | `storageEnvShape()` (spread into the product's env schema; VendorGate's names: `STORAGE_DRIVER`, `S3_*`, `AZURE_STORAGE_*`, `SCAN_PROVIDER`, `CLAMAV_*`), `storageEnvProblems`, `storageConfigFromEnv` |

Error codes: `TYPE_NOT_ALLOWED`, `TOO_LARGE`, `INFECTED`, `SCAN_UNAVAILABLE`, `NOT_FOUND`. Storage keys are never built from
names people type (`safeKey` refuses anything that could leave its folder).

## Sign-in sessions, passwords, audit log, email (0.11.0)

The pieces every product had its own copy of (VendorGate, Quayly, the account service), once.

```ts
import { runKitMigrations, createSessions, createAudit, createMailer, hashPassword, checkPassword, assertStrongPassword } from '@integrata/server-kit';
await runKitMigrations(client);                         // kit_sessions, kit_audit_log — recorded in kit_migrations
const sessions = createSessions({ db: pool, cookieName: 'dm_session', secure: env.production });
app.get('/api/me', sessions.require(), (req, res) => res.json(req.signedIn));
const audit = createAudit(pool);
await audit.write({ tenantId, actor: { type: 'USER', id, name }, action: 'DOCUMENT_ADDED', subject: { type: 'document', id: docId } });
const mailer = createMailer({ smtpUrl: env.SMTP_URL, from: env.MAIL_FROM, production: env.production });
```

| Piece | What |
|---|---|
| `createSessions` | Cookie holds a random token, the table its SHA-256. `start` (replaces the browser's old session), `load`, `finishTwoStep`, `switchTenant`, `end`, `endAllFor` (every device, optionally keeping one), `listFor` (signed-in devices), `purgeExpired`; `require()` answers 401 `SIGNED_OUT` / `TWO_STEP_PENDING` and 403 `WRONG_SESSION` (workspace vs platform), and sets `req.signedIn`. 14-day life, 3-day idle by default |
| Passwords | `hashPassword` / `checkPassword` (bcrypt 12, the hashes products already store), `passwordProblem` / `assertStrongPassword` (10+ with letters and digits, or 16+; 400 `WEAK_PASSWORD`) |
| `createAudit` | `write` (UPPER_SNAKE actions; actor USER / KEY / SYSTEM / PLATFORM with a name to show), `list` (paged, by subject, actor, action, dates), `purgeOlderThan` (retention — the only way rows leave; a trigger refuses UPDATE and DELETE otherwise) |
| `createMailer` | SMTP when set (Resend, Zoho, SES), otherwise logged; `outbox` / `lastTo` outside production for tests; refuses line breaks in headers |
| `runKitMigrations` | The kit's tables, recorded in `kit_migrations` (so version numbers never clash with the product's `schema_migrations`); `runMigrations` takes `table` for the same reason |
