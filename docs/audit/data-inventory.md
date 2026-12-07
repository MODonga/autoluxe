# Data inventory (MAP-02)

What the app stores about a person, where it lives, who may read it. Every row marked
`personal` or `secret` is covered by an authorization item in SECURITY-STANDARD.md.

| Data | Where | Class | Who may read it |
| --- | --- | --- | --- |
| Name, email, phone | `users.name`, `users.email`, `users.phone` | personal | the user (own record), admin via `GET /api/v1/admin/orders` customer block; never in a public response |
| Password hash | `users.password` (bcrypt, cost 12) | secret | nobody; never serialized (`$hidden`), never logged |
| Bearer tokens | `personal_access_tokens` (hashed) | secret | the holder only; deleted on logout, expire after `SANCTUM_EXPIRATION` |
| Two-factor secret | `users.two_factor_secret` (encrypted cast) | secret | nobody; shown once as a QR at enrolment |
| Two-factor recovery codes | `users.two_factor_recovery_codes` (encrypted, each hashed) | secret | shown once at enrolment |
| Two-factor last used step | `users.two_factor_last_step` | internal | server only (replay guard) |
| Billing name, address, city, postal code, country | `orders.billing_*` | personal | the order owner and admin; never in a public listing |
| Order amounts, status, car reference | `orders.*`, `payments.*`, `order_events.*` | personal (linked to a person) | order owner and admin |
| Card data | none stored. `payments.card_brand` + `card_last4` only | internal | order owner and admin; the PAN never reaches the server (sandbox gateway) |
| Test-drive booking (user, car, time, note) | `test_drives.*` | personal | the user and admin |
| Inquiry (name, email, message, IP) | `inquiries.*` | personal | admin only (`GET /api/v1/admin/inquiries`) |
| Favourites | `favorites.user_id`, `car_id` | personal (behaviour) | the user and admin aggregate |
| IP address on audit rows | `audit_logs.ip`, `inquiries.ip` | personal | admin only |
| Request log lines | `storage/logs/laravel-*.log` | personal (hashed email, IP, user id) | server operator; 14-day retention |
| Car catalog, brands, photos | `cars`, `brands`, `public/cars/*.jpg` | public | everyone |

Not collected at all: date of birth, national id, precise location, device identifiers, analytics
identifiers, payment card numbers, uploaded files (the app has no upload feature).
