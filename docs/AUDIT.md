# Audit against the Masar backend checklist (Dec 5, 2026)

Baseline: the checklist written from the Masar Backend curriculum (`PROJECT-CHECKLIST`, received Dec 5). The checklist itself is written by another AI and was not verified against OWASP by us; item names are theirs, statuses and evidence here are ours. Status values: Done, Partial, Missing, N/A. Nothing is marked Done without a file, test name or recorded result.

## A. Security

| Item | Status | Evidence |
|---|---|---|
| OWASP Top 10 reviewed | Done | `docs/SECURITY.md`: 28 common mistakes with how each is prevented and where. Covers injection, broken access control, auth, misconfiguration, XSS, CSRF, SSRF, logging. |
| SQL Injection | Done | Eloquent and the query builder only, no raw string SQL with user input. Tests: filter validation, wildcard and injection input in `CatalogTest`. |
| XSS and output encoding | Done | React escapes by default; the API serves JSON with `application/json` (never HTML). New `OutputEncodingTest`: a `<script>` in a car description and an `onerror` image in an inquiry are stored and returned as data. |
| CSRF | Done | `SameSite=Lax` cookie plus an Origin check on every proxied write (`frontend/src/app/api/proxy/[...path]/route.ts`); browser test "proxy blocks cross-origin writes" in `e2e/run2.js`. |
| SSRF | Done | The only server-side fetch of a client-supplied path is the BFF proxy, which has an allow-list of API prefixes and rejects `..`. No feature fetches a user-supplied URL. |
| IDOR / Broken Access Control | Done | `OrderPolicy` on every order route, non-sequential order numbers; `CheckoutTest` proves another user's order is refused. Admin UI 404s for customers and the API returns 403. |
| Authentication and authorization | Done | Sanctum tokens, `EnsureAdmin` middleware on every admin route, role never mass-assignable, optional admin two-factor with challenge tokens (`TwoFactorTest`, 18 tests). |
| Session security | Done | httpOnly, `SameSite=Lax`, `Secure` in production, 7-day expiry, logout revokes the token server-side. |
| Password hashing | Done | bcrypt through the `hashed` cast; `BCRYPT_ROUNDS=4` only in tests. No password or key in tracked files (`git grep` for keys returns nothing; `.env` never committed). |
| Secure file uploads | N/A | The app has no upload feature. Car photos are static files in the repo with attribution. |
| API security, CORS | Done | CORS limited to `FRONTEND_URL`; every private endpoint behind `auth:sanctum`; token never reaches browser JS. |
| Rate limiting | Done | Named limiters: api 120/min, login 20/min per IP plus 5 per email+IP, checkout 10/min, payment 6/min, register and inquiry 10/hour, and five wrong codes kill a two-factor challenge. |
| Secrets management | Done | All secrets from env; `.env` git-ignored and never in history; `.env.example` has no real values; `.env.mysql.example` included. |
| Input validation | Done | Form requests and validator rules on every write; validation error tests in `AuthTest`, `CatalogTest`, `CheckoutTest`. |
| Security headers | Done | CSP (app and API), HSTS in production, `frame-ancestors 'none'`, `nosniff`, `X-Powered-By` removed. `docs/SECURITY.md`. |
| Dependency vulnerabilities | Done | `composer audit`: no advisories. `npm audit`: 0 vulnerabilities after `npm audit fix` on Dec 5 (one low-severity dev-only issue in the eslint toolchain was fixed). |
| Logging and auditing | Done | `audit_logs` table for logins, order transitions, price changes, two-factor enable/disable; Laravel logs for errors. No metrics or alerts (see C). |
| Security report | Done | `docs/SECURITY-REPORT.md`, written for this audit: what was tested, what was found, what was fixed. |

## B. Testing and quality

| Item | Status | Evidence |
|---|---|---|
| Unit tests | Done | `tests/Unit/TotpTest.php` (RFC 4226/6238 vectors); money and pricing rules through feature tests. |
| Integration / feature / API tests | Done | 55 tests, 249 assertions, real SQLite database per test. |
| End-to-end tests | Done | Real Chrome via puppeteer-core: `e2e/run.js`, `e2e/run2.js`, `e2e/twofa.sh`. Playwright is not used; this is the equivalent on the same browser engine. |
| Database testing | Done | Full suite also run on Oracle MySQL 8.4.6 (not mocks) plus the browser suites. |
| Concurrency test | Done | 12 parallel reservations of one car on MySQL 8.4.6: 1x 201, 11x 409, exactly one order. |
| Security audit | Done | `docs/SECURITY-STANDARD.md` v1.0, 89 items: 56 PASS, 14 FAIL (all fixed), 19 N/A with the reason. Findings, repros and the test that proves each fix are in `docs/SECURITY-FINDINGS.md`; evidence in `docs/audit/2026-12-07/`. Residuals: `style-src 'unsafe-inline'` in the web CSP, no password-reset flow, deployment items N/A (nothing deployed). |
| Static analysis | Done | PHPStan 2 with Larastan 3.16 at level 7 over `app/` and `routes/`: **0 errors**, no baseline and no inline ignores. `composer analyse` runs it and CI runs it on every push. Frontend: `eslint` and `tsc --noEmit` clean. Levels 8-9 are not enabled (see LIMITATIONS). |
| Regression tests | Partial | Most bugs found during the build have a test (facets cache, double pay, expiry, illegal transition, two-factor replay). Not every fixed bug got a dedicated test. |
| Code coverage | Partial | No coverage percentage: the PHP build used here cannot load extensions at all (dynamic loading is disabled) and has no `phpize`/`pecl`, so no Xdebug or PCOV can be installed. Coverage is by scenario (58 backend tests, about 45 browser checks) and stated as such in TESTING.md. |
| Tests run in CI | Done | `.github/workflows/ci.yml`: backend tests, frontend lint, type check and production build on every push and pull request. |
| Test run recorded | Done | `docs/TESTING.md` records counts, dates and results, including the Dec 5 runs. |

## C. Architecture and API

| Item | Status | Evidence |
|---|---|---|
| Layered structure / MVC | Done | `routes` -> `controllers` -> `services` (`OrderService`, `PricingService`, `PaymentGateway`, `AuditLogger`) -> `models`/`policies`. See `docs/ARCHITECTURE.md`. |
| RESTful API design | Done | Resource paths, verbs and status codes documented in `docs/API.md`. |
| Request validation and error handling | Done | Form requests; one JSON error shape (`message` plus `errors`); typed `BusinessRuleException`. |
| Pagination, filtering, sorting | Done | Cars (facets, sort, validated page size), orders, admin lists. |
| Authentication and RBAC | Done | Two roles enforced server-side. No finer roles (support/sales) — listed in LIMITATIONS. |
| API documentation | Done | `docs/API.md` endpoint tables with parameters and errors. Not an OpenAPI spec (see LIMITATIONS). |
| Idempotency, webhooks, rate limiting | Partial | Idempotency keys on checkout and payment; rate limiting throughout. Webhooks: N/A, the payment gateway is a sandbox with no external provider. |
| Requirements written | Done | `docs/REQUIREMENTS.md`, written for this audit: functional and non-functional requirements as built. |
| Design decisions explained | Done | `docs/ARCHITECTURE.md` (why Laravel + Next, BFF, integer cents) and `docs/design/README.md` (which design tools were used and which were rejected, and why). |
| SOLID / clean structure | Partial | Services and policies are separated and controllers are thin. `OrderService` carries the whole order lifecycle in one class (about 200 lines); splitting payment, reservation and expiry would be the next refactor. Stated in LIMITATIONS. |
| Observability: logging | Partial | Audit log plus application logs with request context. No metrics, tracing or alerting. |
| Performance: query optimisation, caching | Partial | Indexes on every filtered column (`status`, `body_type`, `fuel_type`, `price_cents`, `published_at`, composite `status+price_cents`), cached facets, and a documented smoke load test (single request 70-95 ms, queries 2-12 ms). No profiling under real production load. |

## D. Documentation and job readiness

| Item | Status | Evidence |
|---|---|---|
| Project README | Done | `README.md`: what it is, stack, features, run instructions (Docker and local), demo accounts, test commands, documentation links. |
| Technical documentation | Done | `docs/ARCHITECTURE.md`, `docs/DATABASE.md`, `docs/API.md`, `docs/DEPLOYMENT.md`, `docs/SECURITY.md`, `docs/TESTING.md`, `docs/USER_GUIDE.md`. |
| LIMITATIONS.md | Done | `docs/LIMITATIONS.md`, updated for this audit. |
| Git workflow | Partial | 40+ commits with descriptive messages, one branch, no pull requests (solo project, no reviewer). |
| Docker / Docker Compose | Done | `docker-compose.yml` runs API, database and web. |
| Environment configuration | Done | `backend/.env.example`, `frontend/.env.example`, `backend/.env.mysql.example`; nothing secret committed. |
| CI/CD pipeline | Done | `ci.yml` runs install, tests, lint, type check and build. No deploy job; the public instance is deployed outside CI. |
| Backups and rollback | Done | Added to `docs/DEPLOYMENT.md` for this audit: mysqldump schedule, where to keep dumps, how to roll a release back. |
| Deployment | N/A, ready to host later | Mohamed chose local-only for now (Dec 5). `docs/DEPLOYMENT.md` is the runbook: nginx config, HTTPS, env, queue and scheduler. |

## What this audit changed
- Added `tests/Feature/OutputEncodingTest.php` (script payloads as data) — the checklist's XSS test with a script string.
- Added `docs/SECURITY-REPORT.md`, `docs/REQUIREMENTS.md`, this file, and a backups and rollback section in `docs/DEPLOYMENT.md`.
- Ran `composer audit` and `npm audit`; fixed the one dev-only advisory.
- Updated `docs/LIMITATIONS.md` with every Partial above.
