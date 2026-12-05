# Architecture

```
Browser  --(HTML, JS)-->  Next.js (server components + route handlers)  --(Bearer token)-->  Laravel API  -->  MySQL
            ^                         |  httpOnly cookie holds token
            +-- /api/proxy/*  --------+  allow-listed paths, same-origin check on writes
```

## Backend (`backend/`)
| Folder | Responsibility |
|---|---|
| `app/Http/Controllers/Api` | Thin controllers: validate, call a service, return a Resource |
| `app/Http/Requests` | Validation rules (`FormRequest`), one per use case |
| `app/Http/Resources` | Response shape. Internal columns never leak (e.g. `user_id`, `idempotency_key`) |
| `app/Services` | Business logic: `OrderService` (state machine, locking, payments), `PricingService` (tax, fees, deposit, finance), `AuditLogger` |
| `app/Services/Payments` | `PaymentGateway` interface + `SandboxGateway` |
| `app/Policies` | Authorisation (`OrderPolicy`) |
| `app/Enums` | `OrderStatus` (with allowed transitions), `CarStatus`, `BodyType`, `Role` |
| `app/Console/Commands` | `orders:expire` (scheduled every minute) |
| `database/seeders` | `CatalogData` blueprint + `DatabaseSeeder` |
| `config/shop.php` | Tax rate, doc fee, deposit %, hold minutes |

### Purchase flow
1. `POST /orders` (auth, throttled): in one DB transaction lock the car `FOR UPDATE`, check it is `available`, snapshot the price into the order, mark the car `reserved`, write an order event. Returns the order with a 30 minute hold.
2. `POST /orders/{number}/pay`: lock the order, verify state and hold, call the gateway, record a `payments` row (success or failure), move to `paid`.
3. Admin `POST /admin/orders/{number}/transition` with `completed` (car becomes `sold`) or `refunded` (car goes back on sale).
4. If nobody pays, `orders:expire` marks the order `expired` and releases the car.

### Order state machine
```
pending_payment -> paid -> completed
       |            \-> refunded
       +-> cancelled
       +-> expired
```
Defined once in `OrderStatus::allowedNext()`; the service refuses anything else.

## Frontend (`frontend/`)
- `src/app`: routes (home, `/cars`, `/cars/[slug]`, `/checkout/[slug]`, `/orders`, `/favorites`, `/test-drives`, `/contact`, `/login`, `/register`, `/admin/*`).
- `src/lib/session.ts`: server-only API client; reads the token from the httpOnly cookie.
- `src/app/api/auth/*`: login/register/logout handlers that set or clear the cookie, plus `two-factor` for the second step of an admin sign-in.
- Admin sign-in with two-factor: password is checked first, then the API returns a short-lived encrypted challenge (5 minutes) instead of a token; `POST /auth/two-factor` exchanges the challenge plus a TOTP code (or a recovery code) for the token. The secret is stored encrypted on the user row; the last accepted time step is stored so a code cannot be replayed.
- `src/app/api/proxy/[...path]`: forwards browser calls to Laravel, only for allow-listed prefixes, blocks cross-origin writes.
- `src/components`: UI. Animated pieces use `motion` (hero text, card hover and entrance, scroll reveal, count-up, favourite heart, menu transitions, shimmer skeletons, marquee). `prefers-reduced-motion` is respected.
- Car images are real photographs of each car model (80 models), downloaded from Wikimedia Commons (CC BY, CC BY-SA, CC0 or public domain) into `frontend/public/cars/`. Author, licence and source page for every photo are in `frontend/src/lib/photo-credits.json`, shown on each car page and on `/photo-credits`. The `CarPhoto` component maps brand and model to the file. For production, replace them with the dealer's own photos of each car (`car_images` + CDN).

## Design decisions
- **Money as integer cents** to avoid float rounding. Percentages in basis points.
- **Order number is random** (`AL-XXXXXXXX`), not the auto-increment id, so sales volume cannot be guessed and ids cannot be enumerated. Routes use `{order:number}`.
- **Soft delete cars** so historic orders still reference them.
- **BFF pattern** instead of exposing the API token to JavaScript.
- **Cache holds only arrays** (Laravel does not unserialize objects from cache by default; an early bug here was found by the browser E2E and covered by a test).
