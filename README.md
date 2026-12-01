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
