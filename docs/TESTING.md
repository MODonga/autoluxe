# Testing

## Backend: PHPUnit (`php artisan test`)
70 tests, 638 assertions, in-memory SQLite (64 feature: 18 two-factor, 13 checkout, 9 auth, 8 catalog, 8 security-standard, 3 admin-command, 3 API-errors, 2 output-encoding; plus 6 TOTP unit).
- **Auth**: registration, weak password, mass assignment, login throttle, equal errors for unknown user, admin guards, admin car create/edit/delete.
- **API error shape**: unauthenticated calls with no `Accept` header answer 401 JSON (never a redirect or a 500), unknown API paths answer 404 JSON, customers on admin routes answer 403 JSON.
- **Two-factor**: RFC 4226/6238 test vectors, enrolment, wrong code, replayed code, recovery code used once, challenge expiry and tampering, five-attempt lock, disable rules (password plus code), customers excluded, `SHOP_REQUIRE_ADMIN_2FA` enforcement, secret encrypted at rest.
- **Catalog**: filters and sorting, hidden unpublished/sold cars, validation of filters and page size, wildcard and SQL-injection input, finance maths, view counter, facets cache.
- **Admin price edit**: a valid price is stored in integer cents and the API refuses one below $500, above $5,000,000 or not a number, leaving the stored price untouched; the browser suite drives the inline field in the admin table.
- **Admin handover**: `php artisan admin:create` creates the first admin, promotes an existing account instead of duplicating it, and refuses a password that breaks the app's own rule.
- **Checkout**: full purchase flow, second buyer blocked, idempotency, IDOR, declined card then success, double pay, expiry command, price snapshot, Luhn, cancel rules, illegal admin transition, test-drive double booking and hours, inquiry honeypot.

## Browser end-to-end (`./scripts_e2e.sh`)

The script installs `e2e/node_modules` with `npm ci` if it is missing, so it works from a fresh clone, and it exits non-zero when either suite fails.
Resets and seeds the DB, starts API and production build of the web app, drives Chrome with puppeteer-core (`e2e/run.js`, `e2e/run2.js`), prints PASS/FAIL, writes screenshots to `docs/screens`. Covers browsing and filters (UI and URL), invalid filter handling, pagination, registration validation, open-redirect guard, login, reserve, decline then pay, order page, favourites, test-drive booking, inquiry, admin create car and deliver order, admin guard for customers, proxy hardening, mobile screenshots. It also fails on any uncaught page error or unexpected console error.

`e2e/twofa.sh` (`e2e/twofa.js`) drives admin two-factor in a real browser: enrol with a code computed from the setup key, confirm the QR renders, sign in with a code, refuse a wrong code without creating a session, turn two-factor off with password plus code, and confirm password-only sign-in works again. 15 checks.

## Security-standard suite (`tests/Feature/SecurityStandardTest.php`)
One test per item of docs/SECURITY-STANDARD.md that needed a code change, and each one fails on the
code before the fix: API errors carry no internals even with `APP_DEBUG=true`, a 20 MB body answers
413, one account is locked across rotating IPs, the public API answers 429 with `Retry-After`, a
token dies after `SANCTUM_EXPIRATION`, the seeder creates no demo account in production, a failed
login and a 403 each write a log line without the email.

`e2e/ui-audit.js` drives Chrome over 16 routes: every route renders with no console error, no
horizontal overflow at 320/390/768/1280, and a visible focus ring on the first controls.
`e2e/ui-quality.js` walks 19 pages at 1280 and 390 and reports the machine-checkable items of the UI
checklist: 10 checks per page and width, 380 in total. It includes an axe-core run against WCAG 2.1 A
and AA on every page and on the 404, so a contrast, label or landmark regression fails the run.
Current result: 380 checks, 0 failed, on the identity branch (19 pages, 1280 and 390). It is a CI gate in the security workflow.
`scripts/check-classes.mjs` proves every Tailwind class used in `frontend/src` resolves in the built CSS,
and that every `var(--x)` names a declared token.

## Static checks
`composer analyse` in `backend/` runs PHPStan 2 with Larastan 3.16 at level 7 over `app/` and `routes/`.
Result on this commit: **0 errors**, with no baseline file and no inline `@phpstan-ignore`.
The code carries real type information instead of suppressions: `@property` docblocks on every model
(so `status` is `OrderStatus`, `published_at` is a date, relations are typed), `BelongsTo<Car, $this>`-style
relation generics, and return types on every controller, request and service method.
CI runs the same command before the test suite.

`npm run lint`, `npx tsc --noEmit`, `npm run build` in `frontend/`.

## Known test gap
Concurrency (two simultaneous reservations) relies on MySQL/InnoDB row locks. The PHPUnit suite runs on SQLite, which serialises writes, so it checks the sequential outcome (second buyer rejected) but cannot reproduce a true parallel race. The parallel race is checked separately on MySQL 8.4.6 (below), and a smoke load test is described there too; capacity against a production web server is untested.

## MySQL-compatible verification
`scripts_mysql_check.sh` runs the PHPUnit suite on MariaDB 11.4 (MySQL-compatible) and fires 12 parallel
`POST /orders` requests for the same car. Result: 58 tests pass (the suite was 58 tests at that time); 1 request gets 201, 11 get 409, and exactly one order exists.

## Oracle MySQL 8.4.6 verification (distribution target)
`scripts_mysql8_check.sh [tests|race|e2e]` against MySQL 8.4.6 (official generic Linux tarball): migrations and seed OK,
58 PHPUnit tests pass (265 assertions; the suite was 58 tests at that time), 12 parallel reservations of one car gave 1x 201 and 11x 409 with exactly 1 order,
and the browser E2E (checkout, declined card, payment, favorites, admin, test drive, inquiry) passed. The only console error
is the intentional 402 from the declined-card step.

Re-run on Dec 5 on the final commit (09420af, light palette) with `scripts_mysql8_check.sh` and `e2e/mysql_e2e.sh`:
58 PHPUnit tests pass (265 assertions; the suite was 58 tests at that time), the 12-parallel race gave 1x 201 and 11x 409 with exactly one order,
`run.js` passed (only the intentional 402), and `run2.js` passed 17 of 17 checks with no console errors.

## Clean-install check
The archive (`git archive`) was unpacked in an empty folder and installed using only README Option B: composer install,
migrate and seed, 58 tests pass (the suite was 58 tests then), npm install, lint, tsc and production build clean, both servers answer 200.
This found and fixed two gaps (missing `frontend/.env.example`, missing `tests/Unit`).

## Load smoke test (`e2e/load_run.sh`, `e2e/load.js`)
Run on Dec 5 against MySQL 8.4.6, PHP's built-in development server with 8 workers, and the Next.js production server. Every request returned 200: no timeouts, no 5xx.
- `GET /api/v1/cars?page=1&per_page=12`: 110 requests, 10 at a time, 9.3 s (about 12 requests/s), p50 685 ms, p95 1389 ms.
- `GET /api/v1/cars/{slug}`: 110 requests, 10 at a time, 8.1 s (about 14 requests/s), p50 600 ms, p95 1183 ms.
- Server-rendered `/cars` page: 60 requests, 6 at a time, 11.2 s (about 5 requests/s), p50 1062 ms, p95 1543 ms.
- A single request on its own takes 70-95 ms end to end, and the database work inside it is 2-12 ms. The higher figures above are queueing in the single-threaded development server, not application time.
- The runs stay under the 120-per-minute API limit; above it the limiter answers 429 by design.

## Honest coverage statement
Coverage is by scenario, not a measured percentage. No coverage driver can run here: this PHP build disables
dynamic loading, so a prebuilt Xdebug/PCOV cannot be loaded, and it has no `phpize`/`pecl` to compile one.
70 backend tests plus about 45 browser checks
cover the main flows. Not covered: real payment provider, email, cross-browser (Chrome only), automated accessibility audit, and capacity or throughput testing against a production web server.
No bug is known, but absence of bugs cannot be proven. Bugs found and fixed during testing are listed in PROGRESS.md.
