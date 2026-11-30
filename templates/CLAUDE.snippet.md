## Integrata Standard (read first)

This product follows the **Integrata Standard** — `integrata-platform/STANDARD.md` and `GLOSSARY.md`
(https://github.com/rsambamurthy/integrata-platform). VendorGate is the reference implementation.

- Import the standard, never copy it: UI from `@integrata/ui`, server set-up from `@integrata/server-kit`,
  public API and webhooks from `@integrata/api-kit`. If a second product would need it, it goes into a kit first.
- Screen words and status codes come from GLOSSARY.md (Business Partners, Administration, Supplier, UPPER_SNAKE codes).
- No raw colours or product-level button / alert / modal / table CSS — use the kit and `--ig-*` tokens.
- TypeScript strict, zod on every input, pg-boss for jobs, pino logs, exceljs (never `xlsx`), versioned migrations.
- Public API at `/api/v1` with workspace API keys, OpenAPI, Idempotency-Key, signed `X-Integrata-*` webhooks.
- Staff MFA, CSRF guard, 404 for records the user cannot see, at most 20 problems in an error.

### Differences from the Integrata Standard
<!-- List each allowed exception with the reason, e.g. "Quayly: schema-per-tenant (kept; sound isolation)". -->
