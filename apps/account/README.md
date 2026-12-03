# Integrata account service

One sign-in for every Integratatech.ai product (Integrata Standard §5.1, rollout step 5). A **company** is the customer;
**people** have one account and can belong to several companies; products link their workspace to a company and their
users to an account.

- OpenID Connect provider ([oidc-provider](https://github.com/panva/node-oidc-provider)): authorization code + PKCE,
  confidential clients from `ACCOUNT_CLIENTS`. Discovery at `/.well-known/openid-configuration`.
- ID token claims: `sub`, `email`, `email_verified`, `name`, `amr` and the company chosen for that product:
  `org`, `org_name`, `org_role` (OWNER / ADMIN / MEMBER). Scopes `openid email profile org`.
- Products use the server kit's `integrataSignIn()` — never their own OpenID code.
- Sign-up (company + owner), email confirmation, forgotten password, two-step sign-in (authenticator + recovery codes,
  companies can require it), invitations, roles, "sign out everywhere".
- Signing out of the account site makes the next product sign-in ask again; signing out from a product (RP-initiated
  logout) ends the account session too.
- Several companies: the person picks one per product (`prompt=consent` = "Switch company"); with one company nobody asks.
- Everything is audited (`audit_log`); Postgres for every replica (oidc records, sessions, signing keys sealed with
  `ACCOUNT_SECRET`); the `account.purge` job removes expired records nightly.

## Running it

```bash
cd apps/account
npm install                 # kits are linked from ../../packages (install-links)
cp .env.example .env        # then edit
npm run dev                 # API on :4100
npm run dev:web             # screens on :5174 (proxying the API)
npm test                    # needs Postgres; TEST_DATABASE_URL or postgresql://vendor:vendor@localhost:5433/integrata_account_test
```

Schema changes: edit `server/src/db/schema.ts`, then `npx drizzle-kit generate --name <what>`. Migrations run on start.

## All three locally

`scripts/three-apps.mjs` (Playwright) runs the whole journey against the account service on 127.0.0.1:4300, VendorGate on
localhost:4400 and Quayly on localhost:4500: an Integrata account is created, the administrator links both workspaces,
then a fresh browser signs in once at Integrata and enters VendorGate and Quayly without a password.

## Deploying (Railway)

Service from this repository, Dockerfile `apps/account/Dockerfile` (build context = repository root, see `railway.json`),
health check `/api/health`, its own Postgres, domain `account.integratatech.ai`. Variables: `DATABASE_URL`,
`ACCOUNT_URL=https://account.integratatech.ai`, `ACCOUNT_SECRET` (32+ random characters, never changed), `ACCOUNT_CLIENTS`,
`SMTP_URL`, `MAIL_FROM`.

`ACCOUNT_CLIENTS` is a JSON list, one entry per product:

```json
[{ "id": "vendorgate", "name": "VendorGate", "secret": "<32 random characters>",
   "redirectUris": ["https://vendorgate.integratatech.ai/api/auth/integrata/callback"],
   "postLogoutRedirectUris": ["https://vendorgate.integratatech.ai/staff/login"] }]
```

## What comes next (step 5)

- Phase 2: shared billing — one invoice per company across products (`company_products` records which products each
  company uses).
- Phase 3: one platform console (an admin API on this service).
