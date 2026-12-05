# Requirements as built

Written for the Dec 5 checklist audit (the project was built first and documented second). These are the requirements the delivered code actually meets; anything not met is in `docs/LIMITATIONS.md`.

## Functional

| # | Requirement | Where |
|---|---|---|
| F1 | A visitor can browse 160 cars (20 per body type, 8 types, 80 models, 26 brands), filter by brand, body type, fuel, price, year, mileage, transmission and condition, sort, and paginate | `/cars`, `CarController@index`, `facets` |
| F2 | A car page shows price, specs, finance estimate, photos with attribution, similar cars | `/cars/[slug]`, `finance`, `related` |
| F3 | A visitor can register, sign in, and stay signed in for 7 days | `/register`, `/login`, Sanctum tokens in an httpOnly cookie |
| F4 | A signed-in customer can save favourites, book a test drive within business hours, and send an inquiry | `/favorites`, `/test-drives`, `/contact` |
| F5 | A customer can reserve a car with a deposit, see the price breakdown, pay with a sandbox card, and track the order | `/checkout/[slug]`, `/orders`, `OrderService` |
| F6 | An unpaid reservation holds the car for 30 minutes, then expires and releases it | `orders:expire` scheduled command |
| F7 | Two customers can never buy the same car | row lock in `OrderService::place` |
| F8 | An admin can see dashboard KPIs, create and edit cars, deliver or refund orders, and read inquiries | `/admin/*` |
| F9 | An admin can protect the account with an authenticator app and recovery codes | `/admin/security`, `TwoFactorController` |
| F10 | Every sensitive action is audited | `audit_logs`, `AuditLogger` |
| F11 | English only, prices in USD, integer cents end to end | `config/shop.php`, `Money` |

## Non-functional

| # | Requirement | Where |
|---|---|---|
| N1 | Server-side validation and authorisation on every write; no trust in the client | form requests, policies, `EnsureAdmin` |
| N2 | No known high or medium vulnerabilities in dependencies | `composer audit`, `npm audit` (Dec 5) |
| N3 | The browser never holds the API token | BFF proxy, httpOnly cookie |
| N4 | Every page usable with a keyboard, with visible focus and a skip link | `a11y` pass, `docs/design/DESIGN.md` |
| N5 | WCAG AA contrast in the final palette | `designlang` token check, `docs/design/design-tokens.json` |
| N6 | Responsive from 390 px to desktop | browser suites capture mobile screenshots |
| N7 | Runs on SQLite for a quick start and on MySQL 8.4.6 as the distribution target | `docs/TESTING.md` |
| N8 | One command to run locally | `docker-compose.yml` |
| N9 | The whole flow is covered by automated tests that run in CI | `ci.yml`, `docs/TESTING.md` |
| N10 | Documentation good enough for someone else to run, test and extend it | `README.md`, `docs/*` |
