# Integrata glossary

One word per concept, in every product. **Screen word** is what users read. **Code / API word** is used in
code, database, API paths and event names. Change a word here first, then in the products.

## Parties and people

| Concept | Screen word | Code / API word | Replaces |
|---|---|---|---|
| Any outside company we deal with (master list) | **Business Partners** | `party` / `parties` | VendorGate "Parties" |
| A company that sells to the buyer | **Supplier** | `supplier` (VendorGate keeps `vendor` in existing tables) | "Vendor" on screens |
| A company the user sells to | **Customer** | `customer` | — |
| Another forwarder or C&F agent quoting to us | **Partner agent** | `partnerAgent` | "Agent" alone |
| Someone bidding in a sourcing event | **Bidder** | `bidder` | — |
| A person who signs in to our product | **User** | `user` | "Staff member" |
| The customer's company account in our product | **Workspace** | `tenant` | "Company account" |

## Areas of the product

| Concept | Screen word | Code / API word |
|---|---|---|
| Non-transactional setup (users, roles, master lists, integrations, billing) | **Administration** | `admin` |
| Bundle of permissions | **Role** | `role` |
| What a role may do | **Permission** | `area.action` |
| Approval steps by value / type | **Approval levels** | `approvalLevels` |
| Supplier-facing website | **Supplier portal** | `portal` |

## Documents

| Concept | Screen word | Code / API word |
|---|---|---|
| Request for prices sent to several parties | **RFQ** | `rfq` |
| Price offer we send a customer | **Quotation** | `quotation` |
| Price offer a partner agent sends us | **Agent quote** | `agentQuote` |
| Buyer's order to a supplier | **Purchase order (PO)** | `purchaseOrder` |
| Supplier's notice that goods have shipped | **Shipment notice (ASN)** | `shipment` |
| A purchase order the C&F agent expects to move (from the buyer's system) | **Expected shipment** | `shipmentProjection` (`/shipment-projections`) |
| Notice that cargo is ready | **Readiness notice** | `readinessNotice` |
| Bill of lading / air waybill | **BL / AWB** | `transportDocument` |
| Supplier's or agent's bill | **Invoice** | `invoice` |
| Signed agreement | **Contract** | `contract` |

## Status words

Screens show the **label**; APIs and databases store the **code**. Use the nearest one; add new ones here.

| Code | Label | Meaning |
|---|---|---|
| `DRAFT` | Draft | Being prepared, not sent |
| `INVITED` | Invited | Asked to take part, not started |
| `IN_PROGRESS` | In progress | The other side is working on it |
| `SUBMITTED` | Submitted | Sent for review |
| `IN_APPROVAL` | In approval | Waiting for approval levels |
| `SENT_BACK` | Sent back | Returned for changes |
| `APPROVED` | Approved | Approved internally |
| `REJECTED` | Rejected | Turned down |
| `SENT` | Sent | Sent to the other party |
| `ACCEPTED` | Accepted | The other party agreed |
| `ACTIVE` | Active | In force / in use |
| `ON_HOLD` | On hold | Paused by a person or a rule |
| `COMPLETED` | Completed | Finished |
| `CANCELLED` | Cancelled | Stopped before finishing |
| `EXPIRED` | Expired | Past its end date |
| `EXPECTED` | Expected | Announced but not yet ready or shipped (expected shipments) |
| `READY` | Ready | Goods ready to ship (readiness notice) |
| `SHIPPED` | Shipped | Goods have left (shipment notice received) |

Events between products: `purchase_order.issued`, `purchase_order.revised`, `purchase_order.accepted`, `shipment.created`,
`shipment.cancelled`, `invoice.approved`, `webhook.tested`. Their data is defined once in `@integrata/api-kit` (`contracts.ts`).

Quayly stores lower-case statuses today (`draft`, `confirmed`…). It keeps them internally and maps them to these
codes in its public API; new tables use the codes above.

## Formats

| Thing | Format |
|---|---|
| Dates on screen | `30 Nov 2026`, `30 Nov 2026, 14:05` |
| Dates in API | ISO 8601 UTC |
| Money on screen | Currency code + amount; Indian grouping for INR (`INR 1,25,000`) |
| Numbers like PO / contract | `PREFIX-YYYY-0001` (yearly) or `PREFIX-00001` (running) |
