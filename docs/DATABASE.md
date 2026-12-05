# Database

MySQL 8 (InnoDB). Migrations live in `backend/database/migrations`.

| Table | Purpose | Notable constraints |
|---|---|---|
| `users` | Accounts. `role` = customer/admin. Two-factor columns: `two_factor_secret` (encrypted), `two_factor_confirmed_at`, `two_factor_last_step` (replay guard), `two_factor_recovery_codes` (encrypted, hashed codes) | unique email; `role` not mass-assignable; 2FA columns written only through `User` methods |
| `brands` | Make | unique name and slug |
| `cars` | Listings. `price_cents` bigint, `status` available/reserved/sold | unique `vin`, unique `slug`, indexes on status+price, brand+model, body_type, fuel_type, featured, published_at; soft deletes |
| `favorites` | User saved cars | unique (user_id, car_id) |
| `orders` | A reservation/purchase with price snapshot (`price/tax/fees/total/deposit_cents`) | unique `number`, unique (user_id, idempotency_key), index on status and expires_at |
| `payments` | Every charge attempt (success and failure) | unique `reference`; stores only brand and last4, never the full card number or CVC |
| `order_events` | Status timeline | |
| `test_drives` | Booked slots | unique (car_id, scheduled_at) prevents double booking |
| `inquiries` | Contact messages | |
| `audit_logs` | Who did what, with IP | indexed by action and subject |
| `personal_access_tokens`, `cache`, `jobs` | Framework | tokens expire after 7 days |

Seeding: `php artisan migrate:fresh --seed`.
