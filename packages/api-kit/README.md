# @integrata/api-kit

The public API and events of every Integratatech.ai product (Integrata Standard §4). VendorGate and Quayly use it.

| Export | What |
|---|---|
| `newApiKey(prefix)`, `hashKey`, `bearerAuth({ prefix, lookup, attach })` | workspace keys `vg_…` / `qy_…`, stored as SHA-256; the product keeps the rows |
| `envelope`, `newEventId`, `EVENT_NAME` | `{ id, event, product, tenant, occurredAt, data }`, names `object.past_tense_verb` |
| `webhookHeaders`, `signature`, `newSigningSecret` | `X-Integrata-Event / -Delivery / -Timestamp / -Signature: sha256=HMAC(secret, ts + "." + body)`; `legacy: 'VendorGate'` adds the old names |
| `verifyWebhook` | receivers: signature over the raw body, 5-minute window |
| `postWebhook`, `retryDelay`, `RETRY_DELAYS` | one delivery (never throws), retries 1 min → 6 h |
| `checkTarget`, `isPrivateIp`, `TARGET_MESSAGES` | outbound addresses: https and public in production |
| `idempotency({ store, scope })`, `memoryStore`, `IdempotencyStore` | `Idempotency-Key` on writes: same key + body → first answer again (24 h) |
| `sqlStore(query)`, `IDEMPOTENCY_TABLE_SQL` (0.4) | The same store in PostgreSQL for any product with a pg pool; `sweep()` drops answers after 25 h |
| `ledgerPlatform`, `ledgerClient`, `LedgerError` (0.5) | The Integrata Ledger client: companies and keys (platform token); migration steps, vouchers with Idempotency-Key, cancel by source, reports (company key) |
| `openApi`, `breakingChanges`, `ApiRoute` | OpenAPI 3.1 from the routes' zod schemas; CI check for breaking changes |
| `money`, `Money`, `ListQuery`, `pageOf`, `listAnswer` | `{ amount: "12.00", currency }`, `page` / `pageSize` / `since` |
| `PurchaseOrderData`, `ShipmentData`, `PurchaseOrderAcceptedData`, `EVENT_DATA` | event data shared by sender and receiver |
| `ApiError` | `{ error, code, details }` with a status (the server kit's error handler answers it) |

## Use

```js
import { bearerAuth, idempotency, openApi } from '@integrata/api-kit';
router.get('/openapi.json', (_req, res) => res.json(openApi({ title, version: '1.0.0', keyPrefix: 'qy', routes })));
router.use(bearerAuth({ prefix: 'qy', lookup: (hash) => findWorkspaceByKeyHash(hash), attach: (req, p) => { req.tenant = p.tenant; } }));
router.use(idempotency({ store, scope: (req) => req.tenant.id }));
```

Receiving events (raw body needed — `express.json({ verify: (req, _res, buf) => { req.rawBody = buf; } })`):

```js
const v = verifyWebhook({ secret, body: req.rawBody, header: (n) => req.get(n) });
if (!v.ok) return res.status(401).json({ error: 'Bad signature', code: v.reason });
const order = PurchaseOrderData.parse(req.body.data); // apply v.delivery once
```

## Release
Build, commit `dist/`, then `git subtree split --prefix packages/api-kit` and push the commit to `api-kit-release`; pin it.

## Links between products (0.2)

- **Freight contracts** (buyer's VendorGate ↔ C&F agent's Quayly), in `EVENT_DATA`:
  - `readiness_notice.submitted` / `.cancelled`
  - `freight_enquiry.requested` / `.cancelled`
  - `freight_quotation.sent` / `.accepted`
  - `transport_document.issued`
  - `freight_invoice.issued`
- **Files inside events:** `FileData` (PDF or image, base64, up to about 4.5 MB).
- **`inboundEvents({ findLink, apply, touched })`:** the receiving address `/api/v1/inbound/<product>/<token>`. It handles:
  - the token, the signature over the raw body and the 5-minute window;
  - the envelope, and the data against its contract;
  - the `{ received, ...result }` answer.

  `apply` must apply each delivery id once.
- **`deliveryOutcome(attempts, ok, RETRY_DELAYS)`:** the next state for a product's delivery log (SENT, FAILED with the next time, or GAVE_UP).

## zod 4 (0.3)

Contracts are zod 4 schemas. OpenAPI comes from zod's own `z.toJSONSchema` (OpenAPI 3.0 style `nullable`, input view), so
`zod-to-json-schema` is no longer needed.
