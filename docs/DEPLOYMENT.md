# Deployment and operations

## What is live now

<https://web-production-87a5644c.up.railway.app> is a Railway deployment of `main`. Its frontend build matches the repository. Two things to check on any deployment of this app, because both fail quietly:

- **The scheduler.** `orders:expire` runs from `php artisan schedule:work` (or cron). Without it a 30-minute hold never expires: the car stays reserved and the order page looks right while being wrong.
- **`API_URL`** on the web service must point at the API, and `FRONTEND_URL` on the API must point back at the web origin, or sign-in and the proxy fail.

## Steps

1. Provision MySQL 8. Copy `backend/.env.mysql.example` to `.env`, run `php artisan key:generate`, fill DB credentials and `FRONTEND_URL`.
2. `composer install --no-dev --optimize-autoloader && php artisan migrate --force && php artisan config:cache route:cache`.
3. `php artisan db:seed --force` seeds the catalog only: the demo accounts exist only when `APP_ENV` is `local` or `testing` (AUTH-08), so a deployment starts with no privileged account. Create yours with `php artisan admin:create owner@yourdomain.com` (prompts for the password, promotes an existing account instead of duplicating it), then `php artisan admin:2fa owner@yourdomain.com` to enrol the authenticator app.
4. Run the scheduler (cron `* * * * * php artisan schedule:run`, or the `scheduler` service in `docker-compose.yml`). It runs `orders:expire` every minute, which releases unpaid reservations.
5. Web: `API_URL` must point to the API (server-side only). `npm ci && npm run build && npm start` behind HTTPS (nginx, Vercel, etc.).
6. Put nginx + php-fpm in front of Laravel for production (the Dockerfile uses `artisan serve` to keep the demo to one command).
7. Monitoring: watch `storage/logs`, 5xx rate, and the `orders` table for stuck `pending_payment` rows.

## nginx hardening snippet
```nginx
server_tokens off;
# never serve dotfiles (.env, .git) or backups
location ~ /\.(?!well-known) { deny all; return 404; }
location ~* \.(sqlite|sql|bak|log)$ { deny all; return 404; }
# redirect HTTP to HTTPS
server { listen 80; return 301 https://$host$request_uri; }
```
Set `expose_php = Off` in php.ini, and keep `APP_DEBUG=false` and `APP_ENV=production`.

## Backups and rollback

**Database.** Nightly logical dump plus a binlog if the host offers it:

```bash
# keep 14 daily dumps, gzipped, outside the web root
mysqldump --single-transaction --quick --routines autoluxe \
  | gzip > /var/backups/autoluxe-$(date +%F).sql.gz
find /var/backups -name 'autoluxe-*.sql.gz' -mtime +14 -delete
```

- `--single-transaction` gives a consistent snapshot of InnoDB tables without locking the shop.
- Store dumps on a different disk or object store from the database, and check one restore a month: `gunzip -c dump.sql.gz | mysql autoluxe_restore`.
- Test the restore against a throwaway database, never over the live one.

**Uploaded files.** The app ships car photos as static files in the repository, so there is nothing user-uploaded to back up today. If the dealer photo upload lands later, back up that bucket or directory on the same schedule.

**Release rollback.**
1. Keep the previous release directory: deploy into `/srv/autoluxe/releases/<timestamp>` and point the `current` symlink at it.
2. Before switching, run `php artisan migrate --force` only for additive migrations. A destructive migration gets a written rollback plan first.
3. To roll back: point `current` at the previous release, run `php artisan config:cache && php artisan route:cache`, and restart php-fpm. If the release included a migration, restore the dump taken immediately before it.
4. Keep the last two releases on disk; the rollback is a symlink change, so it takes seconds.

**What is not covered:** no automated failover, no read replica, no off-site log shipping. For a single-store deployment on one host, nightly dumps plus a two-release rollback is the level of protection described here.

## PHP settings that the security standard depends on

`backend/public/.user.ini` carries these for a php-fpm/CGI deployment. The built-in
development server (`php -S`) ignores it, so on a dev box set them in php.ini instead.

| Setting | Value | Why |
| --- | --- | --- |
| `display_errors` | `Off` | a PHP warning must never be printed into a response body (SEC-04, HDR-06) |
| `log_errors` | `On` | the warning still reaches the server log |
| `post_max_size` | `16M` | larger than `SHOP_MAX_REQUEST_BYTES` (1 MB) so the app answers 413 JSON instead of PHP dropping the body at startup (INPUT-07) |
| `upload_max_filesize` | `2M` | the app has no upload feature; kept small |
| `expose_php` | `Off` | no `X-Powered-By` banner |

The proxy in front of the app should also cap the body (`client_max_body_size 2m`), so an
oversized request is refused before it reaches PHP at all.
