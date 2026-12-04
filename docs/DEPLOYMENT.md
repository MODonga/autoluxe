# Deployment and operations

1. Provision MySQL 8. Copy `backend/.env.mysql.example` to `.env`, run `php artisan key:generate`, fill DB credentials and `FRONTEND_URL`.
2. `composer install --no-dev --optimize-autoloader && php artisan migrate --force && php artisan config:cache route:cache`.
3. Seed demo data only on staging: `php artisan db:seed --force` (set `SEED_ADMIN_PASSWORD` first). In production create the admin by tinker and do not run the demo seeder.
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
