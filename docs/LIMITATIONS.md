# Limitations and next steps

Stated plainly so nothing surprises you:
- **Payments are sandbox only.** No real money moves. Real card entry must use a provider such as Stripe so card numbers never reach your server.
- **No emails or SMS** are sent (order confirmations, test-drive confirmation, inquiry replies). Add a mail provider and queued notifications.
- **Car photos are representative, not of the exact car.** One real photo per model (80 models, Wikimedia Commons, Creative Commons or public domain, attribution shown on the site). Colour, trim and model year can differ from the listing, so each car page says so. Some photos show foreign licence plates. A production dealer would upload its own photos of each vehicle (`car_images` + CDN).
- **No email verification or password reset** (there is no mail provider). Admin two-factor authentication is built but opt-in: set `SHOP_REQUIRE_ADMIN_2FA=true` to refuse an admin sign-in until a second factor is enrolled.
- **The admin UI covers the everyday actions, not every field.** Cars: create, edit price, remove. Orders: view, mark delivered, refund. Inquiries: view and update. The audit log and full car editing (photos, specs, description) exist in the API but have no page yet.
- **No capacity planning.** Correctness under a concurrent booking is proven (12 parallel reservations of one car on MySQL 8.4.6 gave one order and eleven rejections), and a smoke load test ran clean, but those numbers come from the development servers. Real capacity needs nginx + php-fpm and a load test against it; see TESTING.md.
- Tax (7%), documentation fee ($495) and deposit (10%, min $500) are placeholders in `config/shop.php`.
- **The security standard has three residuals.** `style-src` keeps `'unsafe-inline'` in the web CSP (Next injects critical CSS inline; no user-controlled CSS exists). There is no password-reset flow and no email channel, so AUTH-06 and AUTH-09 of the standard are N/A. Every deployment item (TLS, backups and a tested restore, least-privilege DB user, rollback, webhook signatures) is N/A because nothing is deployed.
- **PHP static analysis stops at level 7.** PHPStan 2 + Larastan 3.16 report 0 errors at level 7 with no baseline and no ignores (`composer analyse`, also run in CI). Level 7 is where union types, `mixed` and impossible comparisons get checked; getting there took seven real type fixes. Levels 8 and 9 are stricter still about nullable and `mixed` propagation and are not enabled, so the code is not proven clean at those two levels.
- **No code coverage number**: the PHP build used here disables dynamic loading entirely (a prebuilt extension cannot be loaded) and ships no `phpize`/`pecl` to compile one, so neither Xdebug nor PCOV can be installed and `phpunit --coverage` cannot run. Coverage is by scenario.
- **The API is documented as a table** in `docs/API.md`, not as an OpenAPI specification.
- **Two roles only** (customer, admin). No support or sales role.
- **`OrderService` is one class** for reservation, payment, expiry and transitions (about 200 lines). It works and is tested; splitting it is the next refactor.
- **No metrics, tracing or alerting**; there is an audit log and application logs.
- **No webhooks**: the payment gateway is a sandbox with no external provider to call back.
- **Git history has no pull requests**: one developer, one branch, descriptive commits.
- **The browser suites were red on CI for two setup reasons, both fixed.** The seeded demo accounts were given an empty password, because `.env.example` ships `SEED_ADMIN_PASSWORD=` and `SEED_CUSTOMER_PASSWORD=` empty and an empty value overrides the seeder's default, so the documented demo passwords did not work on a fresh clone; the seeder now falls back on an empty value. The screenshot folder the suites write to was an absolute path on one machine; it is now resolved from the script and created if missing. The sign-in retry helper in `e2e/lib/signin.js` is a safety net against a slow first paint and was never the cause of those failures.
- **Order expiry needs the scheduler running.** A hold expires after 30 minutes only if `php artisan schedule:work` (or the cron entry) is running. Without it a reservation never expires, the car stays reserved, and the order page looks correct while being wrong. This is a deployment prerequisite, not a bug in the code.
- **Two browser checks are known to be slow.** `e2e/twofa.js` takes longer than a single 120-second command window on the development machine, so it is run on its own.
- English and USD only, as requested.
