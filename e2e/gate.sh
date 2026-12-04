#!/usr/bin/env bash
export PATH=~/bin:$PATH
cd /downloads/carshop/backend || exit 1
php artisan migrate:fresh --seed --force >/tmp/seed.log 2>&1 || { echo SEED_FAILED; exit 1; }
php -S 127.0.0.1:8000 -t public public/index.php >/tmp/api.log 2>&1 &
cd /downloads/carshop/frontend
NODE_ENV=production npx next start -p 3000 >/tmp/next.log 2>&1 &
sleep 6
cd /downloads/carshop
node e2e/shot_light.js
cd frontend
for u in "" "cars" "cars/2020-honda-ridgeline-sport-rlgp"; do echo "== detect /$u"; npx impeccable detect http://127.0.0.1:3000/$u 2>&1 | tail -15; done
rm -rf /tmp/dl; npx designlang http://127.0.0.1:3000/ -o /tmp/dl -n autoluxe 2>&1 | tail -3
ls /tmp/dl
pkill -f "php -S 127.0.0.1:8000"; pkill -f "next start"; pkill -f next-server
