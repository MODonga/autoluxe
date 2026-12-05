#!/usr/bin/env bash
set -u
export PATH=$HOME/bin:$PATH
cd /downloads/carshop/backend || exit 1
php artisan migrate:fresh --seed --force >/tmp/seed.log 2>&1 || { echo SEED_FAILED; tail -5 /tmp/seed.log; exit 1; }
php -S 127.0.0.1:8000 -t public public/index.php >/tmp/api.log 2>&1 &
cd /downloads/carshop/frontend || exit 1
NODE_ENV=production npx next start -p 3000 >/tmp/next.log 2>&1 &
sleep 7
cd /downloads/carshop || exit 1
node e2e/twofa.js; echo "TWOFA_EXIT=$?"
pkill -f "php -[S] 127.0.0.1:8000" || true
pkill -f "next-serve[r]" || true
pkill -f "next start" || true
