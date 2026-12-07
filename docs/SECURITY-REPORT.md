# Security report (what was tested, what was found, what was fixed)

Scope: the API and the web app in this repository, as of Dec 5, 2026. Method: code review against the OWASP Top 10 categories, automated tests, and real-browser checks. This is not a third-party penetration test.

## Found and fixed during the build

| # | Issue found | Fix | Test |
|---|---|---|---|
| 1 | Facets were cached as objects and could leak between requests | cached arrays, cache key per filter set | `CatalogTest` facets test |
| 2 | Double click on pay could charge twice | order row locked, already-paid is a no-op, idempotency key per user | `CheckoutTest` double pay |
| 3 | Expired reservations were not released | scheduled `orders:expire` command with a test | `CheckoutTest` expiry |
| 4 | `X-Powered-By` exposed the framework | header removed | `docs/SECURITY.md` |
| 5 | No CSP; `frame-ancestors` unset | CSP on app and API, `frame-ancestors 'none'`, HSTS in production | `docs/SECURITY.md` |
| 6 | CORS was open | limited to `FRONTEND_URL` | config, `docs/SECURITY.md` |
| 7 | Proxy could be abused to reach other API paths (SSRF-style) | allow-list of prefixes, `..` rejected | `e2e/run2.js` proxy checks |
| 8 | Admin login had only a password | optional two-factor with single-use codes, recovery codes, replay guard, five-attempt lock | 18 tests in `TwoFactorTest`, `e2e/twofa.sh` |
| 9 | One low-severity advisory in a dev dependency | `npm audit fix`; both audits now clean | `npm audit`, `composer audit` |
| 10 | An unauthenticated API call with no `Accept` header returned 500 (Laravel tried to redirect to a named `login` route that does not exist in an API-only app) | `redirectGuestsTo(fn () => null)` plus a JSON 401 renderer | `ApiErrorsTest` (4 endpoints, 401 JSON) |

## Verified protections (with evidence)

- **Injection**: ORM only; injection and wildcard input tested (`CatalogTest`).
- **Output encoding**: JSON content type everywhere; script payloads stored and returned as data (`OutputEncodingTest`).
- **Access control**: `OrderPolicy`, non-sequential order numbers, `EnsureAdmin` on every admin route, 403 for customers, UI 404 (`CheckoutTest`, `TwoFactorTest`).
- **CSRF**: `SameSite=Lax` plus Origin check on proxied writes (`run2.js`).
- **Session**: httpOnly, Secure in production, 7-day expiry, server-side revocation on logout.
- **Passwords**: bcrypt; no password or key in git history.
- **Rate limits**: api 120/min, login 20/min per IP and 5 per email+IP, checkout 10/min, payment 6/min, register/inquiry 10/hour, 5 wrong codes per two-factor challenge.
- **Audit trail**: logins, order transitions, price changes, two-factor changes.
- **Dependencies**: `composer audit` no advisories; `npm audit` 0 vulnerabilities (Dec 5).

## Known gaps (also in LIMITATIONS.md)

- No email verification, no password reset (no mail provider).
- Two roles only; no support/sales role.
- No WAF, no IDS, no external penetration test, no load test against a production web server.
- HTTPS must be terminated in front of the app; HSTS is sent by the app itself.
- The sandbox payment gateway must be replaced before real money is involved.

---

## Sign-off against docs/SECURITY-STANDARD.md v1.0

| | |
| --- | --- |
| Project / repo | autoluxe (Laravel 13 + Next 16 + MySQL) |
| Commit audited | `293e3f2` |
| Date | 7 December 2026 |
| Auditor | Instinct, running every item against the code and the running app |
| Items PASS / FAIL / N/A | 89 items: **56 PASS, 14 FAIL (all fixed), 19 N/A** with the reason in SECURITY-FINDINGS.md |
| Critical open | 0 (AUTH-08 fixed) |
| High open | 0 (SEC-04, HDR-06, AUTH-02, API-01, HDR-02 fixed) |
| Medium open | 0 (INPUT-07, AUTH-05, LOG-01, LOG-02, SEC-03, MAP-02, MAP-03 fixed) |
| Low open | 0 (DEP-06 fixed by docs/audit/dependencies.md) |
| Test that proves each fix | `tests/Feature/SecurityStandardTest.php` — one test per item that changed code |
| Evidence | `docs/audit/2026-12-07/` (route inventory, probes before, probes after) |
| Re-run after the fixes | 7 December 2026, same day: 66 PHPUnit tests / 616 assertions on SQLite and on MySQL 8.4.6, PHPStan level 6 clean, browser suites green. Final state on `f2b1078`: 70 tests / 638 assertions on SQLite and MySQL 8.4.6, PHPStan level 6 still clean |

Residuals, stated rather than hidden:

- `style-src` keeps `'unsafe-inline'` in the web CSP: Next injects critical CSS inline and the app
  has no user-controlled CSS. `script-src` is nonce-based.
- Deployment items (TLS, environments, backups/restore, least-privilege DB user, rollback,
  webhook signatures) are N/A because nothing is deployed: delivery is the repo plus a local run.
  DEPLOYMENT.md documents each one; no restore has been performed because there is no production
  database to restore.
- There is no password-reset flow and no email channel, so AUTH-06 and AUTH-09 are N/A. That is a
  product gap, not a security pass.
