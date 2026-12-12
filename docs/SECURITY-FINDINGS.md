# Security findings — autoluxe

Audit of `docs/SECURITY-STANDARD.md` v1.0, run 7 December 2026 against commit `293e3f2`
(the commit audited) and fixed forward. Evidence: `docs/audit/2026-12-07/`
(`routes.txt`, `live-probes-before.txt`, `live-probes-after.txt`).

89 items. Every item below was a real failure reproduced against the running app or the code,
not a review note. Items not listed here either passed with the command in the standard, or are
N/A with the reason recorded at the end.

## Critical

### [CRITICAL] AUTH-08 — the seeder shipped an admin account with a documented password in every environment
- Where: `backend/database/seeders/DatabaseSeeder.php:20`
- Repro: `APP_ENV=production php artisan db:seed --force`, then
  then log in as `admin@autoluxe.test` with the password the seeder documented → 200 and an admin token.
- Impact: account takeover of the admin panel on any deployment that ran the documented seed step.
- Fix: the demo accounts are created only when `app()->environment(['local','testing'])`; the catalog still seeds everywhere.
- Test: `tests/Feature/SecurityStandardTest.php::test_demo_accounts_are_not_seeded_in_production`

## High

### [HIGH] SEC-04 / HDR-06 — API errors leaked the exception class, absolute paths and a trace
- Where: `backend/bootstrap/app.php` (no renderer for `HttpExceptionInterface`)
- Repro: `curl -s http://127.0.0.1:8000/api/v1/nope` returned
  `{"message":"The route api/v1/nope could not be found.","exception":"Symfony\\Component\\HttpKernel\\Exception\\NotFoundHttpException","file":"/downloads/carshop/backend/vendor/larave…` with `APP_DEBUG=true`.
- Impact: framework version, server paths and internal call structure to any unauthenticated caller.
- Fix: one JSON shape for every `HttpExceptionInterface` (`{message, code}`) plus a generic 500 renderer that excludes validation/auth/business exceptions. Detail goes to the log only.
- Test: `test_api_errors_leak_no_internals_even_with_debug_on` (runs with `app.debug = true`)

### [HIGH] AUTH-02 — no per-account login limit; a botnet could spray one account
- Where: `backend/app/Http/Controllers/Api/AuthController.php:33`
- Repro: 25 failed logins for one email, each from a different `REMOTE_ADDR`, all answered 422; nothing ever returned 429 for the account.
- Impact: unlimited password guessing against a known email from rotating hosts.
- Fix: a second counter keyed on the account alone (`login-account:<email>`, 25 failures / 15 min) next to the existing email+IP (5 / 5 min) and per-IP (20 / min) counters.
- Test: `test_login_is_rate_limited_per_account_across_ips`

### [HIGH] API-01 — the public API had no rate limit at all
- Where: `backend/routes/api.php` (the `api` limiter was defined in `AppServiceProvider` and never attached)
- Repro: 130 sequential `GET /api/v1/cars?per_page=1` → 130× `200`, no `429`.
- Impact: unbounded scraping and a cheap way to exhaust the database connection pool.
- Fix: `throttle:api` on the whole `v1` group (300/min per user or IP), on top of the per-route limiters. After the fix: 320 requests → 300× 200 and 20× 429 with `Retry-After: 29`.
- Test: `test_public_api_routes_are_rate_limited`

### [HIGH] HDR-02 — the web app's CSP allowed inline scripts
- Where: `frontend/next.config.ts` (`script-src 'self' 'unsafe-inline'`)
- Repro: `curl -sI http://127.0.0.1:3000/ | grep -i content-security-policy` showed `script-src 'self' 'unsafe-inline'`.
- Impact: any HTML injection anywhere in the app becomes script execution; the CSP stopped being a second line of defence.
- Fix: a per-request nonce with `'strict-dynamic'` in `frontend/src/middleware.ts`; Next stamps the nonce on its own scripts. After the fix the header reads `script-src 'self' 'nonce-…' 'strict-dynamic'` and the pages still render (browser suites green).
- Residual: `style-src` keeps `'unsafe-inline'` because Next injects critical CSS inline and the app has no user-controlled CSS.

## Medium

### [MEDIUM] INPUT-07 — an oversized body was not refused; the app answered 200
- Where: no size guard in the middleware stack
- Repro: 20 MB `POST /api/v1/inquiries` → `200` (PHP dropped the body at startup and printed a warning into the response on a host with `display_errors=On`).
- Impact: a cheap way to make the app process empty requests and, with display_errors on, to print server internals.
- Fix: `EnsureRequestSize` middleware → `413 {"code":"payload_too_large"}` above `SHOP_MAX_REQUEST_BYTES` (1 MB); `backend/public/.user.ini` sets `display_errors=Off` and `post_max_size=16M` so the app's 413 answers before PHP's own limit.
- Test: `test_an_oversized_body_is_rejected_with_413`

### [MEDIUM] AUTH-05 — bearer tokens never expired
- Where: `backend/config/sanctum.php` (`'expiration' => null`)
- Repro: a token issued today still answered `GET /api/v1/auth/me` with 200 after travelling the clock 8 days.
- Impact: a stolen token stayed valid forever.
- Fix: `SANCTUM_EXPIRATION` (default 10080 minutes = 7 days).
- Test: `test_bearer_tokens_expire`

### [MEDIUM] LOG-01 — auth and authorization failures left no searchable log line
- Where: `backend/app/Http/Controllers/Api/AuthController.php`, `backend/app/Http/Middleware/EnsureAdmin.php` (no `Log::` call anywhere in `app/`)
- Repro: a failed login and a 403 on `/api/v1/admin/dashboard` wrote nothing to the log.
- Impact: an incident could not be reconstructed from logs.
- Fix: `auth.login.failed`, `auth.login.locked`, `auth.2fa.failed` and `authz.denied` with route, IP, user id and a truncated SHA-256 of the email (never the email itself).
- Test: `test_failed_login_is_logged_without_personal_data`, `test_admin_denial_is_logged`

### [MEDIUM] LOG-02 — log channel had no retention window
- Where: `backend/.env.example` (`LOG_CHANNEL=stack` → `single`)
- Repro: `grep LOG_ .env.example` showed a single-file channel; `LOG_DAILY_DAYS` was unused.
- Fix: `LOG_CHANNEL=daily`, `LOG_DAILY_DAYS=14`, `LOG_LEVEL=warning`.

### [MEDIUM] SEC-03 — `.env.example` did not document keys the app reads
- Where: `backend/.env.example`
- Repro: `comm -23` of the `env()` keys used by the app against the example file listed `FRONTEND_URL`, the `SHOP_*` values and the seed passwords as missing.
- Fix: added `FRONTEND_URL`, `SANCTUM_EXPIRATION`, `SHOP_MAX_REQUEST_BYTES`, the demo pricing values and `SEED_ADMIN_PASSWORD` / `SEED_CUSTOMER_PASSWORD` (empty placeholders).

### [MEDIUM] MAP-02 — no data inventory
- Where: missing document
- Fix: `docs/audit/data-inventory.md` — every personal or secret field, its table and who may read it.

### [MEDIUM] MAP-03 — trust boundaries were not written down
- Where: missing document
- Fix: `docs/audit/trust-boundaries.md` — one enforcement point per arrow, including the boundaries that deliberately do not exist.

### [MEDIUM] Phase 14 — the standard's verification suite was not in CI
- Where: `.github/workflows/` had only tests and a build
- Fix: `.github/workflows/security.yml` with five blocking jobs (dependencies, committed secrets, static analysis + tests, UI integrity, live headers), plus the two scripts it calls: `scripts/check-classes.mjs` (UI-04: 381 classes used, 381 resolved at the final commit) and `e2e/ui-audit.js` (UI-01/03/05: 16 routes, four widths, focus ring).
- Deviation: the standard's examples use Playwright; this repo already drives Chrome through `puppeteer-core`, so the same checks run through that harness instead of adding a second browser stack.

## Post-audit findings

Advisories that appeared after the 7 December audit, and what was done about them.

### [MEDIUM] DEP-01 — two advisories against nesbot/carbon, published 10 December 2026
- Where: `backend/composer.lock`, transitive through `laravel/framework`
- Found by: the `composer audit` step of `.github/workflows/security.yml` failing on commit `a57c5e7`
  (a README-only commit, so the failure was a newly published advisory, not a code change)
- Advisories: PKSA-f7y1-63y2-26n7 / CVE-2026-141398 (`isoFormat()` and `translatedFormat()` take
  quadratic time in the length of the format string) and PKSA-4m8w-st5d-6d84 / CVE-2026-140253
  (`CarbonInterval::fromString()` takes quadratic time in the number of parts). Both medium, both CPU
  exhaustion rather than data exposure.
- Affected versions: `<=3.15.1`
- Fix: `composer update nesbot/carbon --with-dependencies`, 3.15.1 to 3.15.2, which also moved
  `symfony/clock` and `symfony/error-handler` one patch. `composer audit` now reports none.
- Verified on the commit that carries the fix: 70 PHPUnit tests / 638 assertions, `run`, `run2`,
  `twofa` and `ui-audit` all green, and the security workflow green on `d676dfe`.

### [MEDIUM] DEP-02 — twelve advisories on 12 December 2026 against laravel/framework and guzzlehttp/guzzle
- Where: `backend/composer.lock`, direct (`laravel/framework`) and transitive (`guzzlehttp/guzzle`)
- Found by: the `composer audit` step of `.github/workflows/security.yml` failing on commit `65f5bf2`
  (a documentation-only commit), so a new advisory batch rather than a code change
- Versions we were on: `laravel/framework` 13.44.1, `guzzlehttp/guzzle` 8.6.0
- Advisories: ten medium against `laravel/framework`, two low against `guzzlehttp/guzzle`. The ones that
  matter for a public instance behind a proxy: IP spoofing (`>13.19.0,<13.45.0`), `TrustProxies`
  accepting non-path `X-Forwarded-Prefix` values and injecting them into generated URLs, unescaped Vite
  asset-tag attributes via the same header, an open-redirect bypass in `RedirectResponse::enforceSameOrigin()`,
  operator injection in the two-argument `whereRelation()` / `wherePivot()`, memory exhaustion in
  validation message formatting, and three `distinct`-rule validation bypasses. Guzzle: response header
  lines misread as separate headers, and proxy credentials disclosed to tunneled origins.
- Fix: `composer update laravel/framework guzzlehttp/guzzle --with-dependencies` →
  `laravel/framework` 13.46.0 and `guzzlehttp/guzzle` 8.7.0. `composer audit` now reports none.
- Verified on the commit that carries the fix: 70 PHPUnit tests / 638 assertions, PHPStan level 7 with
  0 errors, and `run`, `run2`, `twofa` and `ui-audit` all green.
- Open action outside the repository: the public instance was built before this fix and has to be
  redeployed before it runs the patched framework.

## Not applicable, with the reason

| Item | Why |
| --- | --- |
| AUTH-06 password reset | no reset endpoint and no email channel exist; the app has no way to send a link, so there is nothing to test. Recorded as a product gap, not a pass. |
| AUTH-09 email verification | no email channel; registration does not promise a verified address |
| UPL-01…UPL-05 | no upload feature: no `->file()`, `->store()` or `move_uploaded_file` anywhere in `app/` |
| INPUT-04 markdown | no markdown rendering anywhere in the web app |
| INPUT-05 SSRF | no feature fetches a user-supplied URL; the only outbound call is the sandbox payment gateway with a fixed host |
| API-05 include bounds | no `include` parameter; responses are fixed shapes |
| WEB-04 session rotation | token authentication, no server-side session to fixate; every sign-in issues a new token |
| UI-07 theme flash | single light theme; there is no dark mode to flash |
| OPS-01, OPS-02, OPS-03, OPS-04, OPS-07, OPS-08 | nothing is deployed: delivery is a repo plus a local run. DEPLOYMENT.md documents TLS, environments, backups/restore and rollback, but no restore has been performed because there is no production database. Not green, not claimed. |
| SEC-08 credentials | no deployment credentials exist; the GitHub push token is scoped to this repo and rotated by the owner |
