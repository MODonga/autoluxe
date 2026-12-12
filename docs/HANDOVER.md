# Handover

Everything you need to take this project over and run it yourself.

## What you have

- **Repository:** `https://github.com/MODonga/autoluxe` (private, `main` branch). Access is granted by adding
  your GitHub account as a collaborator: ask the owner, and accept the invitation GitHub emails you.
  No credential of any kind is stored in this repository or in these documents.
- **Archive:** `autoluxe.zip` — the same tree, with no `vendor/`, `node_modules/` or build output. Unzip it and follow *Run it* below.
- **Live instance:** <https://web-production-87a5644c.up.railway.app> (storefront, admin panel at `/admin`). It is a Railway deployment of this repository, redeployed on 12 December from `main` at `be10e8d`; that deploy installed `laravel/framework` v13.46.0 and `guzzlehttp/guzzle` 8.7.0, the versions that carry the 12 December security fixes. Its frontend build matches this tree: a production build of it and the live site serve the same eight JavaScript chunk names. Treat it as a demo: sandbox payments, seeded catalogue.
- **It also runs on your own machine**, from this repository or from the archive; see *Run it* below, and the Windows notes in `README.md` if you are on Windows.

## Requirements

| Tool | Version used here | Notes |
| --- | --- | --- |
| PHP | 8.4 | with `pdo_sqlite` and `pdo_mysql` |
| Composer | 2.x | |
| Node.js | 22 | npm ships with it |
| MySQL | 8.0 or newer | optional: SQLite works for a local start |

## Run it

```bash
# API
cd backend
composer install
cp .env.example .env
php artisan key:generate
touch database/database.sqlite
php artisan migrate --seed          # 160 cars; demo accounts only when APP_ENV is local
php artisan serve                   # http://127.0.0.1:8000

# Web
cd ../frontend
npm install
cp .env.example .env.local
npm run dev                         # http://localhost:3000
```

For MySQL instead of SQLite, copy `backend/.env.mysql.example` over `.env` and create the database first.

## Create your own admin

The seeder never creates a privileged account outside a local or testing environment, so a real install starts with no admin. One command creates the first one:

```bash
cd backend
php artisan admin:create you@example.com
```

It asks for the password twice, with hidden input, and refuses one that breaks the rule (at least 10 characters, upper and lower case, one number). The display name defaults to "Store Admin"; pass `--name="Your Name"` to set it. If the email already exists it promotes that account instead of creating a duplicate, so it is safe to run again. For scripted installs, `--password=` takes the password from the command line; leave it out on a shared machine.

Then attach an authenticator app:

```bash
php artisan admin:2fa you@example.com
```

It prints a setup key and an `otpauth://` link you can open in Google Authenticator, Authy, 1Password or any TOTP app, and asks for one code to confirm. To require a second factor for every admin sign-in, set `SHOP_REQUIRE_ADMIN_2FA=true` in `backend/.env`.

Admin panel: sign in at `/login` with that email, then open `/admin`.

## Demo values you will want to change

These are placeholders, not business decisions. All of them live in `backend/config/shop.php`:

| Setting | Value shipped | What it is |
| --- | --- | --- |
| `tax_rate` | 7% | sales tax added at checkout |
| `doc_fee_cents` | $495 | documentation fee |
| `deposit_rate` / `deposit_min_cents` | 10%, minimum $500 | deposit taken at reservation |
| `hold_minutes` | 30 | how long an unpaid order holds the car |

Payments run against a **sandbox gateway**: no real money moves and no card data leaves the machine. `backend/app/Services/Payments/` holds the `PaymentGateway` interface and the sandbox implementation; a real provider (Stripe, Adyen) is a new class behind that interface, with no change to the order code.

Car photos are real photographs from Wikimedia Commons, one per model, representative of the model rather than the exact car; the credit line is on `/photo-credits` and each car page says so.

## What was verified, and how

Every line below was run on this code, not assumed.

| Check | Result |
| --- | --- |
| Backend test suite (`php artisan test`) | 70 tests, 638 assertions, all passing on SQLite |
| Same suite on Oracle MySQL 8.4.6 | passing |
| Concurrency: 12 parallel reservations of one car | 1 success, 11 rejections, exactly one order in the database |
| Static analysis (`composer analyse`) | PHPStan 2 + Larastan, level 7, 0 errors, no baseline and no inline ignores |
| Browser end-to-end (`./e2e/all.sh run`, `./e2e/all.sh run2`) | full customer and admin journeys in Chrome, console-error guard, each on a freshly migrated and seeded database |
| Admin two-factor (`./e2e/all.sh twofa`) | 15 checks: enrol, sign in with a code, refuse a wrong code, disable |
| UI audit (`./e2e/all.sh ui-audit`) | 16 routes, widths 320/390/768/1280, no overflow, focus ring, no console errors |
| UI quality gate (`./e2e/all.sh ui-quality`, also a CI gate) | 380 checks over 19 pages at 1280 and 390, 0 failed, with axe-core against WCAG 2.1 A and AA in the check set |
| CSS integrity (`scripts/check-classes.mjs`) | 381 of 381 Tailwind classes resolve in the built stylesheet |
| Security review against `docs/SECURITY-STANDARD.md` | 89 items: 56 pass, 14 failed and all 14 fixed, 19 not applicable; findings, fixes and the test that proves each one are in `docs/SECURITY-FINDINGS.md` |
| Clean install from this archive | composer install, migrate and seed, full suite, static analysis, `npm ci`, lint, type-check and production build, then `admin:create` on the fresh install |

What is **not** covered is listed in `docs/LIMITATIONS.md` and repeated in the honest-coverage section of `docs/TESTING.md`. In short: no real payment provider, no email or SMS, Chrome only, no measured coverage percentage, and no load test against a production web server.

## Where things are

```
backend/
  app/Http/Controllers/        API controllers (auth, cars, orders, favorites, test drives, inquiries, admin/*)
  app/Models/                  Eloquent models, typed
  app/Services/OrderService.php  reservation, payment, expiry and the order state machine
  app/Services/Payments/       PaymentGateway interface + sandbox gateway
  app/Services/TwoFactor/      TOTP implementation (RFC 6238) and recovery codes
  app/Console/Commands/        orders:expire, admin:create, admin:2fa
  database/migrations/         schema
  database/seeders/            catalog seeder (160 cars, 20 per body type)
  routes/api.php               every endpoint
frontend/
  src/app/                     pages (App Router): home, cars, car detail, compare, checkout, orders,
                               favorites, test drives, contact, photo credits, admin dashboard/inventory/
                               orders/inquiries/security
  src/lib/                     API client and the server-side proxy that keeps the token in an httpOnly cookie
  src/components/              UI components
docs/                          all documentation, screenshots and audit evidence
e2e/                           browser end-to-end scripts
```

## Documentation map

| Document | What it answers |
| --- | --- |
| `README.md` | what the project is, how to run it, demo accounts for local use |
| `docs/USER_GUIDE.md` | walkthrough of the customer and admin screens, with screenshots |
| `docs/ARCHITECTURE.md` | how the pieces fit, why the token lives in a cookie, order state machine |
| `docs/API.md` | every endpoint, its inputs and its errors |
| `docs/DATABASE.md` | tables, relationships, money as integer cents |
| `docs/TESTING.md` | what is tested and how to re-run it, including the known gap |
| `docs/SECURITY.md` | the security decisions and the mistakes deliberately avoided |
| `docs/SECURITY-FINDINGS.md` | the audit findings, each with repro and the test that proves the fix |
| `docs/SECURITY-REPORT.md` | the review summary and sign-off |
| `docs/DEPLOYMENT.md` | production install, nginx, backups, rollback, PHP settings |
| `docs/LIMITATIONS.md` | what is not built, stated plainly |
| `docs/AUDIT.md` | the build log against the requirements list |

## Re-running the checks yourself

```bash
cd backend && php artisan test          # test suite
cd backend && composer analyse          # static analysis
./scripts_e2e.sh                        # browser end-to-end (needs Chrome + puppeteer-core)
./scripts_mysql8_check.sh tests         # suite against MySQL 8 if you have it running
cd frontend && npm run lint && npx tsc --noEmit && npm run build
```

## If something breaks

Send the failing command and the last 30 lines of output. `storage/logs/laravel.log` carries the request id of any server error, and every API error returns a JSON body with a message and no internals.
