# Dependency decisions (DEP-06)

One line per dependency added on purpose. Everything else in the tree is the framework default.

| Package | Why | Alternative considered | Advisories at the time |
| --- | --- | --- | --- |
| `laravel/framework` 13 | the app | Symfony from scratch: far more work for the same result | none open |
| `laravel/sanctum` | bearer tokens for the API | hand-rolled JWT: re-implements token storage and revocation | none open |
| `qrcode` (frontend) | renders the two-factor enrolment QR in the browser, so the secret never leaves the admin's machine | a QR image from a third-party service: would leak the secret to that service | none open |
| `larastan/larastan` 3 + `phpstan/phpstan` 2 (dev) | static analysis at level 6, 0 errors | none needed | none open |
| `puppeteer-core` (dev) | drives the system Chrome for the browser suites | Playwright: a second browser download for the same coverage | none open |

Rules: prefer the framework, then a maintained package; no dependency from a git URL, tarball or
`file:` path; a package with an install script gets read before it is added; `composer audit` and
`npm audit --omit=dev --audit-level=high` run in CI on every push.
