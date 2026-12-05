# Security and the mistakes this project avoids

Each row is a common developer mistake, how it is prevented here, and where to look.

| # | Common mistake | What the project does | Where |
|---|---|---|---|
| 1 | Mass assignment lets users send `role=admin` | `role` is not fillable; test registers with `role=admin` and stays customer | `User.php`, `AuthTest` |
| 2 | IDOR: reading `/orders/5` of someone else | Policy check on every order route; non-sequential order numbers | `OrderPolicy`, `CheckoutTest` |
| 3 | Admin pages hidden only in the UI | Server middleware `EnsureAdmin` on every admin route, plus 404 for non-admins in the UI | `routes/api.php`, `admin/layout.tsx` |
| 4 | Two buyers purchase the same car (race condition) | `lockForUpdate()` inside a transaction | `OrderService::place` |
| 5 | Double charge on double click | Order row locked, already-paid is a no-op, unique idempotency key per user | `OrderService::pay`, `CheckoutForm` |
| 6 | Price changes alter existing orders | Price, tax, fees, deposit snapshotted onto the order | `orders` table |
| 7 | Floats for money | Integer cents, integer percentage math | `Money`, `PricingService` |
| 8 | Rollback hides the failure record or the expiry | Failed payment and expiry are committed, the error is thrown after commit | `OrderService::pay` |
| 9 | Brute force and user enumeration at login | Throttle per email+IP, same error for unknown user and bad password, dummy hash to equalise timing | `AuthController` |
| 10 | Weak passwords | 10+ chars, mixed case, number; bcrypt hashing via cast | `RegisterRequest` |
| 11 | Token stored in localStorage (XSS steals it) | Token only in an `httpOnly`, `SameSite=Lax`, `Secure` (prod) cookie; Next proxy adds it | `auth-proxy.ts`, `proxy/[...path]` |
| 12 | CSRF | SameSite cookie plus Origin check on all proxied writes | `proxy/[...path]/route.ts` |
| 13 | SSRF/path abuse through a generic proxy | Allow-list of API prefixes, `..` rejected | same |
| 14 | Open redirect after login (`?next=//evil.com`) | Only same-site relative paths accepted; E2E test | `AuthForm.tsx` |
| 15 | SQL injection and LIKE wildcard abuse | Query builder only, whitelisted filter keys, `%` and `_` escaped | `Car::scopeFilter`, `CatalogTest` |
| 16 | Unbounded pagination (`per_page=1000000`) | Max 48, validated | `CarController` |
| 17 | Storing card data | Only brand and last 4 stored; CVC and number never logged or saved. Production must use provider tokens (Stripe Elements) | `Payment`, `PayRequest` |
| 18 | Stored XSS in user messages | React escapes output; JSON-LD escapes `<` | `admin/inquiries`, car page |
| 19 | Spam on public forms | Honeypot + rate limit | `InquiryRequest`, `inquiry` limiter |
| 20 | N+1 queries | Eager loading; `preventLazyLoading` enabled in dev | `AppServiceProvider` |
| 21 | Hard deleting rows that orders reference | Soft deletes; FK `restrictOnDelete` | migrations |
| 22 | Missing security headers | Web: CSP, HSTS (production), nosniff, frame deny, referrer, permissions and COOP policies. API: CSP `default-src 'none'`, HSTS (HTTPS), no-store, no `X-Powered-By` | `SecurityHeaders`, `next.config.ts` |
| 23 | Secrets in code | `.env`, seeded passwords from env; `.env` git-ignored | `.gitignore` |
| 24 | Stack traces in prod | `APP_DEBUG=false` in `.env.mysql.example`; JSON error handler | `bootstrap/app.php` |
| 25 | Silent failures and swallowed errors | Domain errors are typed (`BusinessRuleException`) with proper HTTP codes and are kept out of the error log | `BusinessRuleException` |
| 26 | Token never expires | Tokens expire after 7 days and are revoked on logout | `AuthController` |
| 27 | Timezone bugs in bookings | Slots computed in `app.timezone`, stored in UTC | `TestDriveController` |
| 28 | Password-only admin login | Optional two-factor for admins: TOTP (RFC 6238), single-use codes with replay rejection, ten hashed one-time recovery codes, encrypted secret, password plus code to disable | `TwoFactorController`, `Totp`, `User` |

## Before going live
- Replace the sandbox gateway with a real provider and tokenised card entry, add webhooks.
- Serve everything over HTTPS; set `APP_DEBUG=false`, a real `APP_KEY`, strong DB password and seeded-password env vars.
- Add email verification and password reset (there is no mail provider yet). Admin two-factor authentication is included and opt-in; set `SHOP_REQUIRE_ADMIN_2FA=true` so it cannot be skipped.
- Add a CSP header tuned to your CDN and run `composer audit` / `npm audit` in CI.

## Website security checklist audit (Dec 4)

| Item | Status |
|---|---|
| Secret keys server-side only | Pass. `API_URL` and `APP_KEY` are server-side. No `NEXT_PUBLIC_` variables exist. The API token sits in an httpOnly cookie. |
| `.env` and `.git` not publicly served | Pass in the app: Laravel serves only `public/`, and `/.env` and `/.git/config` return 404. `.env` and `*.sqlite` are git-ignored. On a real server, add the nginx rules in DEPLOYMENT.md. |
| Key rotation | Documented below. |
| Rate limit on admin login | Pass. Login is throttled per IP (20/min) and per email+IP, and five wrong codes kill a two-factor challenge. Admin two-factor (TOTP) is built in; set `SHOP_REQUIRE_ADMIN_2FA=true` before going live so it cannot be skipped. |
| Least-privilege roles | Partly. Two roles (customer, admin) and Sanctum token abilities. There is no finer split yet, such as support or sales staff. |
| HTTPS + HSTS | HSTS is sent by the web app in production and by the API on HTTPS. HTTPS itself must be terminated at nginx, a CDN or the host. |
| Security headers and CSP | Pass. CSP was added on Dec 4. The web CSP allows `'unsafe-inline'` scripts because Next injects small inline scripts. A nonce-based CSP would be stricter. |
| Secure + HttpOnly cookies | Pass: `httpOnly`, `SameSite=Lax`, `Secure` in production. |
| `APP_DEBUG=false`, no stack traces or versions | Pass. `.env.example` now defaults to `APP_DEBUG=false`. The API always returns JSON errors. `X-Powered-By` is removed (it showed the PHP version), and Next's `poweredByHeader` is off. Also set `expose_php=Off` in php.ini and `server_tokens off` in nginx. |
| Upload validation | Not applicable: the app has no upload endpoints (car photos are static files). If you add uploads, validate MIME and size, rename the files, store them outside the web root and scan them. |
| Unused packages | `npm audit` and `composer audit` report no known vulnerabilities. The runtime dependencies are minimal (Laravel, Sanctum, Next, React, motion, clsx). `laravel/tinker` is a dev tool, so run `composer install --no-dev` in production. |
| CORS | Fixed on Dec 4: it used to allow any origin. It is now limited to `FRONTEND_URL`. |
| SPF/DKIM/DMARC | Not applicable until the domain sends email (`MAIL_MAILER=log` now). See the notes below. |

### Key rotation
- `APP_KEY`: run `php artisan key:generate` on the server, then redeploy. Sessions and encrypted values signed with the old key stop working. Customers must sign in again.
- API tokens: delete rows from `personal_access_tokens` (or run `php artisan tinker` and call `PersonalAccessToken::query()->delete()`) after any suspected leak. Tokens already expire after 7 days.
- Database password: create a new MySQL user and password, update `.env`, then drop the old user.
- Seeded admin password: change it right after the first deploy, and keep it only in the environment.
- Payment provider keys (when added): rotate in the provider dashboard, update the server env, and never commit them.

### Email domain notes (when you send mail)
- SPF: one TXT record on the domain listing your mail provider, for example `v=spf1 include:_spf.provider.com -all`.
- DKIM: publish the public key the provider gives you as a TXT record, for example `selector._domainkey`.
- DMARC: start with `_dmarc` TXT `v=DMARC1; p=none; rua=mailto:dmarc@yourdomain`. After a few weeks of clean reports, move to `p=quarantine`, then `p=reject`.
