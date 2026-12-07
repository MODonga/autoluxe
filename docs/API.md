# API reference

Base URL: `/api/v1`. JSON in and out. Authenticated routes need `Authorization: Bearer <token>` (the web app does this server-side). Lists are paginated: `{ data: [...], meta: {...}, links: {...} }`. Errors: `422` with `errors` per field, or `{ "message", "code" }` for business rules.

## Auth
| Method | Path | Notes |
|---|---|---|
| POST | `/auth/register` | name, email, phone?, password (10+ chars, mixed case, number), password_confirmation. Returns token + user. Role is always `customer`. |
| POST | `/auth/login` | email, password. 5 failed attempts per email+IP then 429 for 5 minutes. An admin with two-factor enrolled gets `{two_factor_required: true, challenge, expires_in}` instead of a token. |
| POST | `/auth/two-factor` | challenge, and either `code` (6 digits) or `recovery_code`. Five tries per challenge, then the attempt is dead. Returns the token. |
| GET | `/auth/me` | Current user |
| POST | `/auth/logout` | Revokes the current token |

## Catalog (public)
| Method | Path | Notes |
|---|---|---|
| GET | `/cars` | Filters: `q, brand, body_type, fuel_type, transmission, condition, min_price, max_price (USD), min_year, max_year, max_mileage, featured`. `sort`: `newest, price_asc, price_desc, year_desc, mileage_asc`. `per_page` 1-48. Sold and unpublished cars are hidden. |
| GET | `/cars/facets` | Brands, body types with counts, fuel types, price range (cached 5 min) |
| GET | `/cars/{slug}` | Detail (increments views) |
| GET | `/cars/{slug}/related` | Up to 4 similar cars |
| GET | `/cars/{slug}/finance?down_payment=&months=&apr=` | Monthly payment. months in 24,36,48,60,72. |
| GET | `/cars/{slug}/slots?date=YYYY-MM-DD` | Free test-drive slots (Mon-Sat 09:00-18:00, 30 min) |
| POST | `/inquiries` | name, email, message (10-2000), car_id?. Honeypot field `website` must be absent. 10/hour/IP. |

## Customer (auth)
| Method | Path | Notes |
|---|---|---|
| GET | `/favorites` | Saved cars |
| POST | `/favorites/{slug}` | Toggle. Returns `{ is_favorite }` |
| GET | `/orders` | My orders |
| POST | `/orders` | `car_id` + billing_name, billing_address, billing_city, billing_postal, billing_country (2 letters), notes?. Header `Idempotency-Key` (8-64 chars) recommended. 201 on create, 200 when replaying the same key. 409 `car_unavailable` if taken. |
| GET | `/orders/{number}` | Own order only (403 otherwise) |
| POST | `/orders/{number}/pay` | card_number, exp_month, exp_year, cvc. 402 `payment_declined`, 410 `order_expired`, 409 `order_not_payable`. Paying a paid order is a no-op 200. |
| POST | `/orders/{number}/cancel` | Only while `pending_payment` |
| GET/POST | `/test-drives` | POST: car_id, scheduled_at (ISO, 1 hour to 60 days ahead). 409 `slot_taken`, 422 `outside_hours`. |

## Admin (role=admin)
| Method | Path | Notes |
|---|---|---|
| GET | `/admin/dashboard` | KPIs |
| GET | `/admin/brands` | Brand list for forms |
| GET/POST | `/admin/cars` | List (incl. soft-deleted), create (price in dollars) |
| PUT/PATCH/DELETE | `/admin/cars/{id}` | Update, soft delete (blocked while reserved) |
| GET | `/admin/orders`, `/admin/orders/{number}` | |
| POST | `/admin/orders/{number}/transition` | `status`: `completed` or `refunded` (only from `paid`) |
| GET | `/admin/inquiries` | List inquiries |
| PATCH | `/admin/inquiries/{id}` | Change status new/answered/closed |
| GET | `/admin/audit-logs` | Latest 50 per page |
| GET | `/admin/2fa` | Two-factor state: `enabled`, `confirmed_at`, `recovery_codes_left`, `required` |
| POST | `/admin/2fa/setup` | Starts enrolment. Returns `secret` and `otpauth_uri` (409 if already on) |
| POST | `/admin/2fa/confirm` | `code` (6 digits). Turns it on and returns the ten recovery codes once |
| DELETE | `/admin/2fa` | `password` plus `code` or `recovery_code`. Turns it off |

## Rate limits
login 20/min/IP (+5 failures lock per email+IP), two-factor challenge 5 wrong codes per attempt then the attempt is dead, register 10/hour/IP, inquiry 10/hour/IP, checkout and test drive 10/min/user, payment 6/min/user, everything else 120/min.
