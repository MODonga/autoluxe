#!/usr/bin/env bash
# Boots API + frontend, runs the browser E2E script, tears everything down.
set -e
export PATH=~/bin:$PATH
ROOT="$(cd "$(dirname "$0")" && pwd)"; cd "$ROOT/backend" && php artisan migrate:fresh --seed --force >/dev/null
php -S 127.0.0.1:8000 -t public public/index.php >/tmp/api.log 2>&1 &
cd "$ROOT/frontend" && npm run build >/tmp/next-build.log 2>&1
npx next start -p 3000 >/tmp/next.log 2>&1 &
sleep 4
cd "$ROOT" && node e2e/run.js || true; node e2e/run2.js || true
pkill -f "php -S" || true; pkill -f "next start" || true; pkill -f next-server || true
