# Trust boundaries (MAP-03)

Each arrow has exactly one enforcement point. Nothing crosses a boundary without passing it.

| Boundary | What authenticates it | What validates the payload | What limits it |
| --- | --- | --- | --- |
| Browser → Next.js pages and route handlers | `al_token` cookie (HttpOnly, Secure in production, SameSite=Lax), read only in server code | route handlers parse JSON and forward only allow-listed paths; forms validate in React and again in Laravel | `throttle:api` on every API route (300/min per user or IP) |
| Browser → Next.js proxy (`/api/proxy/*`) | same cookie, forwarded as a bearer token | path allow-list (`cars`, `favorites`, `orders`, `test-drives`, `inquiries`, `admin`), `Origin` must equal `Host` on writes | same API budget; `throttle:checkout` / `throttle:payment` on the money routes |
| Next.js server → Laravel API | bearer token from the cookie, or none for public reads | Laravel FormRequests; 1 MB body cap (413) | `throttle:api`, `throttle:login` (20/min per IP), per-account login counter (25/15 min) |
| Laravel → MySQL/SQLite | DB credentials from `.env`, one user per environment | Eloquent bindings only; the two raw fragments are constant SQL with bound parameters | connection pool, statement timeout |
| Laravel → payment provider | `PaymentGateway` interface, sandbox implementation only | amount recomputed server-side from the car row, never from the request | `throttle:payment` (6/min per user) |
| Admin browser → admin API | bearer token + `EnsureAdmin` (role read from the DB row, never from the token) | FormRequests; audit row written per destructive action | same API budget; every denial logged as `authz.denied` |
| Operator → server | SSH/hosting credentials (no deployment yet) | n/a | documented in docs/DEPLOYMENT.md |
| GitHub Actions → repo | `GITHUB_TOKEN` scoped to the repo | n/a | workflow permissions |
| Anything → webhooks | none exist: no inbound webhook route | n/a | n/a |

Deliberately absent: inbound webhooks, user-supplied URL fetching, file uploads, server-side
markdown rendering, and any third-party script. Each absence removes a boundary instead of
guarding one, and is recorded as N/A in docs/SECURITY-FINDINGS.md.
