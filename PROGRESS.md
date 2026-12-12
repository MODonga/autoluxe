# Build log (internal handoff)
Tools: static PHP at ~/bin/php (+ ~/bin/composer.phar). Run: export PATH=~/bin:$PATH ; php ~/bin/composer.phar ... ; php artisan ...
## Day 1 (Nov 30) done
- Backend (Laravel 13, Sanctum): schema, enums, order state machine, row-locking reservation, idempotency, sandbox payment gateway, policies, rate limits, audit log, seeder (160 cars = 20 x 8 body types), 26 passing PHPUnit tests. Committed.
- Frontend (Next 16, Tailwind 4, motion): BFF proxy w/ httpOnly cookie, home, listing+filters, car detail (finance calc, test drive, inquiry), auth, checkout, order page + pay panel.
## Also done Day 1
- All pages built (orders, favorites, test drives, contact, admin dashboard/inventory/orders/inquiries). Browser E2E (scripts_e2e.sh + /tmp/e2e/run.js puppeteer, screenshots in docs/screens) passes full flow: browse, login, reserve, declined card, paid, admin guard, mobile. 27 backend tests green. Bugs found+fixed by E2E: facets cache objects, tailwind config.
## Also done (17:20)
- Docker, CI, docs (README, docs/*.md written), e2e suites run.js + run2.js (all PASS), admin edit price/remove, card input formatting. 29 backend tests.
## TODO next (polish, then final delivery)
- (DONE 17:25) car silhouettes redrawn, mobile filter toggle added, e2e green
- Add docs/USER_GUIDE.md (customer + admin walkthrough with screenshots), refresh screenshots after polish
- Accessibility pass (focus rings, aria labels), keyboard check in e2e
- Try to verify on real MySQL if any way to get mysqld (none found yet; docs state SQLite-tested caveat)
- Final: ./scripts_e2e.sh all green, php artisan test green, then reseed (php artisan migrate:fresh --seed) so DB has no E2E data, zip project excluding node_modules/vendor/.next, deliver via parent with documentation
- Daily 18:00 Cairo report cron is set; delete it when done (Dec 8-12 target)
- MySQL/MariaDB verification done (29 pass, race=1 order). Next: USER_GUIDE.md, a11y pass, final zip.
- USER_GUIDE.md written.
- MySQL 8.4.6 verified, clean install verified, archive /downloads/autoluxe.zip. Next: a11y pass, final rezip.
- Dec 1: a11y basics (focus ring, skip link). Still: full E2E rerun, final package.
- Dec 2: SUV silhouette made taller/boxier; screenshots refreshed. Still: final E2E (run.js then run2.js in one session), final zip.

## Dec 3: design pass (frontend-design, web-interface-guidelines, awesome-design-md Lamborghini style, Playwright-style browser check)
- Fonts: Manrope body, Archivo display. Sharper radii, uppercase buttons, balanced headings, tabular numbers, curly apostrophe, "…" in loading labels, form labels linked with htmlFor, no transition-all, no blur filter animation, nowrap buttons on mobile.
- E2E (run.js, run2.js) pass on the final build; 29 PHPUnit pass.

## Dec 4: security audit, design-tool pass, hero colour rework
- Security (commit b6bcefc): CSP + HSTS in production, CORS limited to FRONTEND_URL, X-Powered-By removed, CSP/CORP on the API, APP_DEBUG=false by default. SECURITY.md and DEPLOYMENT.md updated (key rotation, nginx snippet, SPF/DKIM/DMARC). Open gaps: no admin 2FA, two roles only, HTTPS must be set up on the host.
- TikTok design tools verified on GitHub and applied where they fit (commit be8ddc3): Impeccable detector (4 findings fixed, re-scan clean), designlang (tokens + 100% WCAG contrast), Playwright CLI for visual checks, Taste Skill as guidance. React Bits, GSAP Skills and Transitions.dev left out, reasons in docs/design/README.md.
- Hero colour rework (user feedback: the gold/white gradient "looks AI"):
  - Two-tone gold headline replaced by one near-white headline.
  - Coloured radial glows behind the hero (gold + blue) removed; a neutral white falloff stays.
  - Gold glow under the hero photo and the endless float removed; photo has a 1px ring and a neutral shadow.
  - Primary buttons are flat near-white on dark (no gradient); logo tile flat gold; wordmark one colour.
  - Tracked-caps pill/eyebrow dropped (Impeccable flags it as the default AI SaaS hero); the stock count now opens the sub-paragraph.
  - Test-drive submit demoted to ghost so "Reserve this car" is the only primary on a car page.
  - Impeccable detect reports nothing on home and listing; designlang tokens refreshed.
- Re-verified after the change: 29 PHPUnit on SQLite and on MySQL 8.4.6; race on MySQL 8.4.6 = 1x 201 + 11x 409, one order; run.js + run2.js green on SQLite and on MySQL 8.4.6; lint and tsc clean.
- Dec 4 final check: archive /downloads/autoluxe.zip regenerated from HEAD (15 MB). Clean install from that archive on a fresh directory, following only the README: composer install, key:generate, SQLite migrate --seed (160 cars), npm install, next build, then all pages served 200 (home, /cars, /photo-credits, /login) and the API returned cars. MySQL 8.4.6 suite (PHPUnit, reservation race, both browser suites) green.

## Dec 4: Palette change (Bone + Forest, light)
User chose Bone + Forest from 3 rendered options. 60-30-10: bone canvas #f4f3ef (60), white surfaces (30), forest green #1e6b52 accent on the primary action only (10). Prices ink, badges and logo neutral, header button outlined. Placeholder contrast fixed, test-drive heading level fixed, text widths capped.
Checks: lint, tsc, build clean; PHPUnit 29 pass (SQLite and MySQL 8.4.6); race on MySQL 12 parallel = 1x201 + 11x409; browser suites run.js and run2.js green on SQLite and MySQL; Impeccable detect: 0 on home and listing, 1 advisory (line length) on detail; designlang tokens regenerated.

## Dec 5: full MySQL re-verification on the final commit, one delivery date
- User set one delivery date for everything: Dec 12 (car project, learning platform, portfolio).
- Re-ran the whole MySQL 8.4.6 suite on the final commit 09420af (light palette), because the last MySQL browser run predated the CSS and markup fixes: 29 PHPUnit tests pass (97 assertions); 12-parallel reservation race = 1x 201 + 11x 409 with exactly one order; run.js PASS with only the intentional 402 from the declined-card step; run2.js 17/17 PASS, no console errors.
- Refreshed docs/screens from the light-theme build (the E2E run rewrites them).
- LIMITATIONS.md and TESTING.md: replaced the stale "concurrency tested on SQLite only" caveat with the MySQL 8.4.6 race result. The remaining honest gap is load/throughput testing, which was never done.
- One flaky run during this pass: a leftover next-server from an interrupted run held port 3000, so the checkout page could not reach the API and run.js failed on a missing #billing_address. Not an app bug: after killing the stale server the same suite passed twice. Worth knowing if the E2E is ever re-run on a machine with a stray server.
- Next: rebuild the archive, clean-install from that archive using only the README, final reseed, final zip.
- Dec 5 clean-install check from the archive built at HEAD: unpacked into an empty folder and installed following only README Option B (composer install, key:generate, SQLite migrate --seed, npm install, .env.local, npm run build). 29 tests pass (97 assertions), lint and tsc clean, build clean, home / cars / photo-credits / login all 200, and the listing rendered real seeded cars (Honda Odyssey, Kia Soul, Tesla Model Y). No README gaps found this time.
- Dec 5 load smoke test (`e2e/load.js`, `e2e/load_run.sh`): MySQL 8.4.6 + PHP built-in server (8 workers) + Next production server. All 200s, no timeouts. Listing API 110 req at concurrency 10: 9.3 s, p50 685 ms, p95 1389 ms. Detail API: 8.1 s, p50 600 ms, p95 1183 ms. SSR /cars: 60 req at concurrency 6: 11.2 s, p50 1062 ms, p95 1543 ms. A single request is 70-95 ms end to end with 2-12 ms of database work, so the burst figures are queueing in the single-threaded dev server, not application time. LIMITATIONS.md now carries these numbers instead of "no load testing".

## Dec 5 (evening): admin two-factor authentication, requested by the user
- New: TOTP (RFC 6238) implemented in `app/Services/TwoFactor/Totp.php` with no new composer dependency; verified against the RFC 4226 test vectors.
- User model: encrypted secret, confirmed-at, last-used step (replay guard), ten hashed one-time recovery codes. All written through methods, never fillable.
- API: `POST /auth/two-factor` (challenge + code or recovery code), `GET/POST/DELETE /admin/2fa` (status, setup, confirm, disable). Login returns a 5-minute encrypted challenge instead of a token when an admin has 2FA on. `SHOP_REQUIRE_ADMIN_2FA=true` refuses an admin sign-in until enrolled. `php artisan admin:2fa <email>` enrols from the console.
- Frontend: two-step screen in the login form (code or recovery code), Admin → Security page with QR enrolment (qrcode package), recovery codes shown once, and disable with password + code.
- Tests: 18 feature tests + 6 TOTP unit tests (53 total, 243 assertions), green on SQLite and MySQL 8.4.6; race green; run.js and run2.js green; new `e2e/twofa.sh` 15/15 in a real browser with no console errors.
- Screenshots 13-16 added; README, SECURITY, TESTING, API, DATABASE, ARCHITECTURE, USER_GUIDE, LIMITATIONS and .env.example updated. Demo admin keeps 2FA off so the documented login still works.

## Dec 5 (late): audit against the Masar backend checklist
- Wrote docs/AUDIT.md: every checklist item with status and evidence (Done / Partial / Missing / N/A). No item marked Done without a file, test or recorded result.
- Fixed for the audit: OutputEncodingTest (script payloads as data), docs/SECURITY-REPORT.md, docs/REQUIREMENTS.md, backups and rollback section in docs/DEPLOYMENT.md, npm audit fix (one dev-only low advisory), LIMITATIONS updated with every Partial (no PHPStan, no coverage number, no OpenAPI, two roles, OrderService size, no metrics, no webhooks, no PRs).
- Audits: composer audit clean; npm audit 0 vulnerabilities.
- 55 tests, 249 assertions, green on SQLite.

## Dec 6: clean-install re-check from the final archive, and a real bug found by it
- Clean install from the c50ff73 archive: composer install, key generate, SQLite migrate --seed (160 cars), 58 tests pass, `npm ci` (lock in sync, 398 packages), lint, tsc, production build, all pages 200, API serving cars, admin login OK. `/admin/security` and `/api/auth/two-factor` are in the build.
- Bug found: an unauthenticated call to any protected API route with no `Accept` header returned 500 "Server Error" and wrote an error log, because Laravel's default guest redirect calls `route('login')`, which does not exist in an API-only app. The Next app always sends `Accept: application/json`, so the UI never hit it, and no test covered it.
- Fix: `redirectGuestsTo(fn () => null)` in `bootstrap/app.php` plus a JSON 401 renderer for AuthenticationException. New `ApiErrorsTest`: four protected routes answer 401 JSON with no Accept header, unknown API path 404 JSON, customer on an admin route 403 JSON. 58 tests, 265 assertions, green.

## Dec 7: static analysis (PHPStan 2 + Larastan 3.16, level 6)
- New dev dependencies: `larastan/larastan ^3.16` (pulls PHPStan 2). `backend/phpstan.neon` analyses `app/` and `routes/` at level 6.
- First run: **159 errors**. All fixed in code: no baseline file, no inline ignores. `@property` docblocks on all ten models (so `status` is `OrderStatus`, `published_at` is a date, relations and accessors are typed), `BelongsTo<Car, $this>`-style relation generics, return types on every controller, request, service and middleware method, `array<string, mixed>` on array parameters, typed closures in the facets query.
- Real code fixes the analyser found: `Car` dropped `HasFactory` although no factory exists; `AuthController` replaced an unnecessary nullsafe with an explicit null check; `User::useRecoveryCode()` rewritten to keep the unused codes instead of `unset()` + `array_values()` on an array the analyser could prove empty; `TwoFactorController` parses the confirmed-at value before formatting it.
- One regression caught by the suite during the refactor: `CarController::markFavorites()` was first typed with `Eloquent\Collection` while `show()` passes a `Support\Collection`, which threw a 500 on `GET /cars/{slug}`. Three tests failed and named it; the hint is now `Illuminate\Support\Collection`. This is why the full suite is re-run after typing changes.
- Result: `composer analyse` = **0 errors at level 6** on a cold run (no result cache). Wired as a CI step before the test suite; `composer check` runs analyse + tests.
- Re-verified after the change: 58 tests / 265 assertions on SQLite and on MySQL 8.4.6, MySQL race 1x201 + 11x409 with exactly 1 order, `run.js` pass (only the intentional 402), `run2.js` 17/17, `e2e/twofa.sh` 15/15, frontend lint/tsc/build clean.
- Coverage still not measurable: this PHP build disables dynamic loading (a prebuilt extension cannot be loaded) and ships no `phpize`/`pecl`, so no Xdebug or PCOV. Stated in LIMITATIONS, TESTING and AUDIT with that reason.

## Dec 7: full security audit against docs/SECURITY-STANDARD.md (89 items)
- Ran the standard top to bottom against the code and the running app. 56 PASS, 14 FAIL, 19 N/A with a reason. Findings: `docs/SECURITY-FINDINGS.md`; evidence: `docs/audit/2026-12-07/` (route inventory, probes before, probes after).
- Critical, fixed: the seeder created `admin@autoluxe.test` with a documented password in every environment, production included. It now creates demo accounts only when `APP_ENV` is local or testing.
- High, fixed: API errors leaked the exception class, absolute paths and a trace whenever `APP_DEBUG` was on; the public API had no rate limit at all (130 requests, 130x 200); login had no per-account counter, so a botnet rotating IPs could spray one account; the web CSP allowed inline scripts. Fixes: one JSON error shape plus a generic 500 renderer, `throttle:api` on the whole v1 group (320 requests now gives 300x 200 + 20x 429 with Retry-After), a per-account login counter (25 failures / 15 min), and a per-request nonce CSP in `src/middleware.ts`.
- Medium, fixed: oversized bodies answered 200 (now 413 JSON via `EnsureRequestSize`, plus `public/.user.ini` with display_errors off and post_max_size 16M); tokens never expired (now `SANCTUM_EXPIRATION`, default 7 days); no auth/authz log lines (now `auth.login.failed`, `auth.login.locked`, `auth.2fa.failed`, `authz.denied`, no email in the payload); log retention (daily, 14 days); `.env.example` gaps; the missing data inventory and trust-boundary documents; the standard's verification suite (`.github/workflows/security.yml`, `scripts/check-classes.mjs`, `e2e/ui-audit.js`).
- Verification after the fixes: 66 PHPUnit tests / 616 assertions on SQLite and on MySQL 8.4.6; PHPStan level 6 clean; `run.js` and `run2.js` green with the nonce CSP (no console errors); `e2e/twofa.sh` 15/15; UI audit 16 routes, four widths, focus ring, all green; 264 of 264 Tailwind classes resolve.

## Dec 7 (evening): handover hardening
- Static analysis wired in: PHPStan 2 + Larastan at level 6 over `app/` and `routes/`, 159 errors on the first run, all fixed in code (no baseline, no inline ignores). `composer analyse` = 0 errors; `composer check` = analyse + tests; CI runs it before the suite. One regression the suite caught during the typing pass: a collection hint that broke `GET /cars/{slug}`.
- Admin handover: `php artisan admin:create {email}` creates the first admin or promotes an existing account, prompts for the password with the app's own rule, and prints the `admin:2fa` next step. 3 tests. The demo password was removed from USER_GUIDE, DEPLOYMENT and SECURITY-FINDINGS; it lives only in the README local-development section. The seeder creates no account outside local/testing.
- Clean install re-run from the final archive (`7d2c58a`): composer install, key:generate, migrate --seed (160 cars), 69 tests / 625 assertions, PHPStan 0 errors, `admin:create` exercised on the fresh install, npm ci 0 vulnerabilities, eslint, tsc, production build. All green.
- HEAD `7d2c58a`, pushed to GitHub, 353 tracked files.

## Dec 7 (late): full verification on the final commit 33a75b6
- SQLite: 69 tests / 625 assertions pass. Oracle MySQL 8.4.6: 69 tests / 625 assertions pass.
- MySQL 8.4.6, 12 parallel reservations of one car: 1x 201, 11x 409, exactly one order.
- Browser end-to-end on MySQL 8.4.6: `run.js` passed with only the intentional 402 from the declined-card step; `run2.js` printed E2E2 ALL GOOD (17 checks, empty problem list).
- `e2e/twofa.js`: 15 checks, TWOFA ALL GOOD. `e2e/ui-audit.js`: 36 checks (16 routes, four widths, focus rings), UI AUDIT ALL GOOD.
- `scripts/check-classes.mjs` from `frontend/`: 264 classes used, 264 resolved.
- Note for whoever runs these: `check-classes.mjs` resolves `src` from the current directory, so run it from `frontend/`, as CI does.
- This is the pre-handover verification; it gets re-run on the final commit before Dec 12.

## Dec 7 (evening, after the parent's ask): inline price editor
- `AdminCarActions` no longer opens a browser `prompt()`: Edit price turns the row into an input with Save and Cancel, focused and pre-selected, Enter saves, Escape cancels, and the message renders under the field instead of an `alert()`. Bounds mirror the API rule (numeric, 500 to 5,000,000) and the API's own field error is shown if they ever disagree.
- New test in `AuthTest`: a valid edit (21500.5 -> 2150050 cents) and three refused values (499.99, 5000001, 'free') that leave the stored price untouched. Suite is 70 tests / 638 assertions.
- `e2e/run2.js` drives the inline field and now fails if a prompt or alert dialog appears; `confirm()` stays for destructive actions (deliver an order, remove a car).
- Verified on the commit: run.js (only the intentional 402), run2.js 17/17 with an empty problem list, ui-audit 36/36, 266 of 266 Tailwind classes, suite 70/638 on SQLite and MySQL 8.4.6, PHPStan clean. Screenshots 17-19 in `docs/screens`.

## Dec 7 (night): AutoLuxe gets its own direction, the dark one he approved
- The rejected unified paper/pine spec is gone; branch `design/warm-paper-wip` deleted. The app now uses the direction Mohamed picked from the preview: background #0A0A0C, surface #141418, text #F5F3F0, secondary #A9A6B2, one loud accent #FF4B1F.
- Type: Noto Kufi Arabic for headings, IBM Plex Sans Arabic for body, both self-hosted through `next/font`, tabular figures on every number, uppercase and letter-spacing dropped.
- Live motion: the hero photo scales and lifts as you scroll (motion values driven by `useScroll`), the brand strip is an infinite marquee that pauses on hover, car photos zoom on hover and further on touch, the primary button carries a sweeping light circle, and the stat numbers still count up when they scroll into view.
- Contrast, measured: text 17.9:1 on the background, secondary 8.3:1, accent 5.9:1, dark-on-accent 5.9:1. Everything is at or above 4.5:1. `prefers-reduced-motion` kills the marquee, the sweep, the parallax and the card zoom.
- Fixed on the way: component classes (`.btn`, `.card`, `.glass`, `.input`) were unlayered, so Tailwind utilities could not override them and the mobile Filters toggle stayed visible on desktop. They now live in `@layer components`, and the toggle hides at `lg` as intended. Mobile also gained a nav row, since the header links were desktop-only.

## Dec 8: the redesign merged, and the 340-check gate on the final commit
- Six approved design branches merged: foundation (Bone & Forest tokens, fonts, primitives, shell), cars, home, car detail, checkout, auth. One merge commit each, in that order.
- Post-merge cleanup: favorites renders the shared `ListingCard` and the duplicate `CarCard` is deleted; `Hero` and `CountUp` deleted (unused since the home rebuild); `OrderStatusBadge` retired in favor of the `Badge` primitive; the ui-quality gate now measures `/favorites` with real saved cars, and the heading skip that empty page hid is fixed.
- `e2e/ui-quality.js`: 18 pages x 2 viewports (1280, 390) x 10 checks = 340 checks, 0 failed on `594873c`, axe-core included. Ran in two halves: home, cars, car-detail, login, register, contact, photo-credits (7 pages, 140 checks); checkout, favorites, orders, test-drives, not-found, admin, admin-cars, admin-orders, admin-inquiries, admin-security (10 pages, 200 checks).
- Also green on `594873c`: `run`, `run2`, `ui-audit`, `twofa`; 70 PHPUnit tests / 638 assertions; PHPStan level 7, 0 errors; tsc, eslint, production build; `check-classes` 368 of 368.
- Archive re-cut from `594873c`: 15,718,795 bytes, 481 tracked files, no vendor, `node_modules` or build output.

## Dec 9: the AutoLuxe identity applied
- Tokens: Cream `#F5F3EF` ground, White surfaces, Charcoal `#17191C`, Gold `#B99A65`, plus one derived
  `gold-deep` `#86693A` for text and boundaries on light grounds. Gold measures 2.41:1 on cream and
  2.67:1 on white, so it is charcoal-only; `scripts/contrast.mjs` now asserts both the floors and that
  gold-on-light stays under 3:1.
- Type: Manrope, one self-hosted variable file (400-800), replacing Instrument Serif and Instrument
  Sans. `font-serif` is an alias onto Manrope so display and body differ by size and weight only.
- Home page rebuilt to the identity: "Find your next drive." with the brand / model / price search as a
  plain GET form, a brands row, then car of the week, three cards, the also-on-the-lot rows, body
  types, the twelve checks and the finance band.
- Shell: charcoal footer with a gold hairline and gold column labels; charcoal bands take gold labels.
  The footer's watermark wordmark was failing axe at 1.59:1 and is now 3.16:1.
- New page: `/compare` (identity page 05). Two or three cars side by side on price and twelve spec
  rows, a lowest-price badge, add and remove by query string, so it works with no client state and the
  URL is shareable. Entry points: the header nav and "Compare with another car" in a car's buy box.
- Listing card titles get a fixed two-line box so price rows line up across a row; the checkout submit
  is the page's primary action rather than a secondary outline.
- `e2e/ui-quality.js` now walks 19 pages: 380 checks at 1280 and 390.
- Verified on the identity branch: `ui-quality` 380 checks / 0 failed (19 pages, 1280 and 390);
  `run`, `run2`, `ui-audit` and `twofa` all green, each on a freshly migrated and seeded database;
  70 PHPUnit tests / 638 assertions; PHPStan level 7, 0 errors; tsc and eslint clean; `check-classes`
  381 of 381; `scripts/contrast.mjs` 22 of 22 pairs clear their floor.
- Screenshots: 01 to 12 regenerated by the `run` suite, 13 to 16 by `twofa`, and 01b, 17, 18 and 19
  re-shot by hand because no suite produces them. `run.js` now finds the body-type band by its heading
  instead of a fixed scroll offset. `HANDOVER.md`, `USER_GUIDE.md` and `README.md` needed no change:
  none of them described the old palette.
- Merged to `main` as a fast-forward (5af4993 -> 666f23c), pushed, CI and security both green on
  GitHub for 666f23c, and the delivered archive re-cut from that commit.

## Dec 12: the deadline, and the live instance
- AutoLuxe is live on Railway at https://web-production-87a5644c.up.railway.app (storefront and admin
  panel), deployed from this repository. Verified from here: `/`, `/cars`, `/compare`, `/login` and
  `/photo-credits` all return 200, the page carries the identity, and a production build of this tree
  serves the same eight JavaScript chunk names as the live site, so the deployed frontend is this code.
- Docs brought in line with that: the README leads with the live URL, HANDOVER no longer says nothing
  is hosted and its verified table now carries the ui-quality gate (380 checks) and 381 of 381 classes,
  LIMITATIONS no longer calls the deployment items N/A, DEPLOYMENT names the live instance and the two
  things that fail quietly on a deployment (the scheduler and `API_URL`/`FRONTEND_URL`), USER_GUIDE
  covers the compare page, and TESTING says `main` rather than the branch.
- Still not verified on the live instance, and said so in LIMITATIONS: a tested restore, a
  least-privilege database user, a rollback drill, and whether `schedule:work` is running there.
