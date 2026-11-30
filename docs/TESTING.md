# Testing

## Backend: PHPUnit (`php artisan test`)
29 tests, in-memory SQLite.
- **Auth**: registration, weak password, mass assignment, login throttle, equal errors for unknown user, admin guards, admin car create/edit/delete.
- **Catalog**: filters and sorting, hidden unpublished/sold cars, validation of filters and page size, wildcard and SQL-injection input, finance maths, view counter, facets cache.
- **Checkout**: full purchase flow, second buyer blocked, idempotency, IDOR, declined card then success, double pay, expiry command, price snapshot, Luhn, cancel rules, illegal admin transition, test-drive double booking and hours, inquiry honeypot.

## Browser end-to-end (`./scripts_e2e.sh`)
Resets and seeds the DB, starts API and production build of the web app, drives Chrome with puppeteer-core (`e2e/run.js`, `e2e/run2.js`), prints PASS/FAIL, writes screenshots to `docs/screens`. Covers browsing and filters (UI and URL), invalid filter handling, pagination, registration validation, open-redirect guard, login, reserve, decline then pay, order page, favourites, test-drive booking, inquiry, admin create car and deliver order, admin guard for customers, proxy hardening, mobile screenshots. It also fails on any uncaught page error or unexpected console error.

## Static checks
`npm run lint`, `npx tsc --noEmit`, `npm run build` in `frontend/`.

## Known test gap
Concurrency (two simultaneous reservations) relies on MySQL/InnoDB row locks. The test suite runs on SQLite, which serialises writes, so it checks the sequential outcome (second buyer rejected) but cannot reproduce a true parallel race. Run a load test against MySQL before launch.

## MySQL-compatible verification
`scripts_mysql_check.sh` runs the PHPUnit suite on MariaDB 11.4 (MySQL-compatible) and fires 12 parallel
`POST /orders` requests for the same car. Result: 29 tests pass; 1 request gets 201, 11 get 409, and exactly one order exists.
