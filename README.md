# AutoLuxe: car-selling e-commerce (Laravel + Next.js + MySQL)

English-language storefront, all prices in USD. Customers browse, filter, save, compare finance, book test drives, reserve a car with a deposit and track the order. Admins manage inventory, orders and inquiries.

**Live demo:** <https://web-production-87a5644c.up.railway.app> — the storefront, with the admin panel at `/admin`. It runs on sandbox payments and seeded demo data; see *Limitations* in `docs/LIMITATIONS.md`.

![Home](docs/screens/01-home.png)

> **Demo values and sandbox mode.** The 7% sales tax, $495 documentation fee, 10% deposit (minimum $500) and 30-minute hold are demo values, configured in `backend/config/shop.php`. Payments are **sandbox only**: no real money moves, and the sandbox gateway must be replaced by a real provider before going live. Car images are representative photographs from Wikimedia Commons (not the exact car; credits on the /photo-credits page). Verified on SQLite, MariaDB 11.4 and Oracle MySQL 8.4.6.

## Stack
| Layer | Tech |
|---|---|
| API | Laravel 13, PHP 8.4, Sanctum tokens, Eloquent, PHPUnit |
| Database | MySQL 8 (SQLite used for the automated tests and quick local start) |
| Web | Next.js 16 (App Router, React 19, TypeScript), Tailwind CSS 4, `motion` for animation |
| Ops | Docker Compose, GitHub Actions CI |

## What is beyond plain CRUD
- **Order state machine** with an audited timeline (`pending_payment -> paid -> completed`, plus `cancelled`, `expired`, `refunded`). Illegal transitions are rejected.
- **Double-sale protection**: the car row is locked inside a transaction when reserving, so two buyers cannot take the same car.
- **Reservation hold with expiry**: unpaid orders hold the car for 30 minutes; a scheduled command releases it.
- **Idempotent checkout** (`Idempotency-Key`) and idempotent payment: double clicks and retries never create two orders or two charges.
- **Payment gateway abstraction** (`PaymentGateway`) with a sandbox implementation: Luhn validation, decline and insufficient-funds test cards. Swap for Stripe/Adyen without touching business code.
- **Price snapshot** on every order, **integer-cents money** everywhere (no floats), tax/fee/deposit pricing service.
- **Finance calculator** (amortised monthly payment) and live estimate on the car page.
- **Test-drive booking** with business hours, per-car slot availability and a database unique constraint against double booking.
- **Faceted search** (brand, body type, fuel, price, year, mileage, transmission, condition), sort, validated pagination, cached facets.
- **Admin panel**: dashboard KPIs, inventory create, order delivery/refund, inquiries, audit log API.
- **Audit log** of sensitive actions (logins, orders, price changes, two-factor changes).
- **Two-factor authentication for admins**: authenticator-app codes (RFC 6238, implemented in `backend/app/Services/TwoFactor/Totp.php`), single-use codes, ten one-time recovery codes, QR enrolment from the admin panel, and an optional switch (`SHOP_REQUIRE_ADMIN_2FA=true`) that refuses an admin sign-in until a second factor is enrolled.
- **Backend-for-frontend**: the browser never sees the API token. It lives in an `httpOnly` cookie and a Next.js proxy attaches it.

## Run it

### Option A: Docker
```bash
cp backend/.env.example backend/.env       # then set APP_KEY: docker compose run --rm api php artisan key:generate --show
docker compose up --build
docker compose exec api php artisan db:seed --force
```
Web: http://localhost:3000, API: http://localhost:8000/api/v1

### Option B: local (PHP 8.4+, Composer, Node 22+)
```bash
cd backend && composer install && cp .env.example .env && php artisan key:generate
touch database/database.sqlite && php artisan migrate --seed   # SQLite by default; see backend/.env.mysql.example for MySQL
php artisan serve                   # http://127.0.0.1:8000
cd ../frontend && npm install && cp .env.example .env.local && npm run dev   # http://localhost:3000
```

### Option B on Windows

`touch` and `cp` are not Windows commands. In cmd, replace them with `copy .env.example .env` and
`type nul > database\database.sqlite`; in PowerShell, `Copy-Item` and `New-Item database\database.sqlite`.
Also uncomment `extension=pdo_sqlite` and `extension=sqlite3` in `php.ini`, or migrate stops with
"could not find driver". Nothing here compiles native code: the frontend lockfile has no node-gyp
dependency and the one native package (lightningcss) ships prebuilt Windows binaries, so no Visual
Studio C++ build tools are needed.

Ports 8000 and 3000 must be free. If they are taken, run `php artisan serve --port=8001` and
`npm run dev -- -p 3001`, and set `API_URL` in `frontend/.env.local` to the API port you chose.

### Demo accounts (created by the seeder)
| Role | Email | Password |
|---|---|---|
| Customer | customer@autoluxe.test | Customer#Pass2026 |
| Admin | admin@autoluxe.test | Admin#Pass2026 |

Override with `SEED_ADMIN_PASSWORD` / `SEED_CUSTOMER_PASSWORD`. These accounts exist **only** when `APP_ENV` is `local` or `testing`; a deployment creates none. On a real install, create your own admin: `php artisan admin:create you@example.com` (it prompts for the password and validates it), then `php artisan admin:2fa you@example.com`.

Admin two-factor is **off by default** so the demo admin signs in with the password alone. Turn it on from Admin → Security, or from the console: `php artisan admin:2fa admin@autoluxe.test` (use `--disable` to turn it off).

Sandbox cards: `4242 4242 4242 4242` succeeds, `4000 0000 0000 0002` is declined, `4000 0000 0000 9995` insufficient funds. Any future expiry, any CVC.

### Seed data
160 cars: **20 per body type** across 8 types (sedan, SUV, coupe, hatchback, convertible, truck, wagon, van), 80 models from 26 brands, mix of petrol, diesel, hybrid and electric, new and pre-owned, a few featured/reserved/sold. Seeding is deterministic.

## Tests
```bash
cd backend && php artisan test      # 70 tests: auth, two-factor, catalog, checkout, payments, admin, security rules, admin:create
cd backend && composer analyse      # PHPStan 2 + Larastan, level 7: 0 errors
./scripts_e2e.sh                    # real-browser end-to-end (Chrome + puppeteer-core); installs the driver, exits non-zero on failure
cd frontend && npm run lint && npx tsc --noEmit && npm run build
```
See [docs/TESTING.md](docs/TESTING.md).

## Documentation
- [Architecture](docs/ARCHITECTURE.md)
- [API reference](docs/API.md)
- [Database](docs/DATABASE.md)
- [Security and common mistakes avoided](docs/SECURITY.md)
- [Testing](docs/TESTING.md)
- [Deployment and operations](docs/DEPLOYMENT.md)
- [Handover](docs/HANDOVER.md): create your admin, change the demo values, re-run every check
- [Limitations and next steps](docs/LIMITATIONS.md)
