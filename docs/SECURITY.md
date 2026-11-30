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
| 22 | Missing security headers | nosniff, frame deny, referrer policy, permissions policy, HSTS (HTTPS), no-store on API | `SecurityHeaders`, `next.config.ts` |
| 23 | Secrets in code | `.env`, seeded passwords from env; `.env` git-ignored | `.gitignore` |
| 24 | Stack traces in prod | `APP_DEBUG=false` in `.env.mysql.example`; JSON error handler | `bootstrap/app.php` |
| 25 | Silent failures and swallowed errors | Domain errors are typed (`BusinessRuleException`) with proper HTTP codes and are kept out of the error log | `BusinessRuleException` |
| 26 | Token never expires | Tokens expire after 7 days and are revoked on logout | `AuthController` |
| 27 | Timezone bugs in bookings | Slots computed in `app.timezone`, stored in UTC | `TestDriveController` |

## Before going live
- Replace the sandbox gateway with a real provider and tokenised card entry, add webhooks.
- Serve everything over HTTPS; set `APP_DEBUG=false`, a real `APP_KEY`, strong DB password and seeded-password env vars.
- Add email verification, password reset and MFA for admins (not included).
- Add a CSP header tuned to your CDN and run `composer audit` / `npm audit` in CI.
