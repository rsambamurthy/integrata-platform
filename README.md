# integrata-platform

The shared standard and kits for every Integratatech.ai product.

| Path | What it is |
|---|---|
| `STANDARD.md` | The Integrata Standard — look, words, technology, APIs, security |
| `GLOSSARY.md` | One word per concept, status codes, formats |
| `ROLLOUT.md` | The steps to bring VendorGate, Quayly and the other products onto the standard |
| `packages/ui` | `@integrata/ui` — tokens (`tokens.css`), then AppFrame and components (step 2) |
| `packages/server-kit` | `@integrata/server-kit` — Express set-up, security, sessions + MFA, roles, jobs, logs (step 3) |
| `packages/api-kit` | `@integrata/api-kit` — API keys, `/api/v1` rules, webhooks, events, OpenAPI (step 4) |
| `packages/compliance-kit` | `@integrata/compliance-kit` — ComplyDesk's country-neutral dates, rule matching and filing workflow (India and UK import it) |
| `templates/CLAUDE.snippet.md` | Block to put at the top of every product's CLAUDE.md |

Kits are published as npm packages (GitHub Packages, scope `@integrata`) and imported by each product repo.
Each product stays its own repo and its own Railway deployment.
