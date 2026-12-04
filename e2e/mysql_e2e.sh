#!/usr/bin/env bash
# MySQL 8.4.6 browser E2E, phase 1 (fresh DB + run.js) or 2 (same DB + run2.js)
set -u
PHASE="${1:-1}"
export PATH=~/bin:$PATH LD_LIBRARY_PATH=$HOME/my/libs
M=$(ls -d ~/my/mysql-8.4.6*/ | head -1)
MY="$M/bin/mysql --no-defaults -uroot -S /tmp/my.sock"
$M/bin/mysqladmin --no-defaults -uroot -S /tmp/my.sock ping >/dev/null 2>&1 || { echo "mysqld not up"; exit 1; }
export DB_CONNECTION=mysql DB_HOST=127.0.0.1 DB_PORT=3308 DB_USERNAME=root DB_PASSWORD= DB_DATABASE=autoluxe_e2e
cd /downloads/carshop/backend || exit 1
if [ "$PHASE" = "1" ]; then
  $MY -e "DROP DATABASE IF EXISTS autoluxe_e2e; CREATE DATABASE autoluxe_e2e;"
  php artisan migrate:fresh --seed --force >/tmp/seed.log 2>&1 || { echo SEED_FAILED; tail -5 /tmp/seed.log; exit 1; }
  echo "migrate:fresh --seed OK on MySQL 8.4.6"
fi
php -S 127.0.0.1:8000 -t public public/index.php >/tmp/api.log 2>&1 &
cd /downloads/carshop/frontend || exit 1
NODE_ENV=production npx next start -p 3000 >/tmp/next.log 2>&1 &
sleep 6
cd /downloads/carshop || exit 1
if [ "$PHASE" = "1" ]; then node e2e/run.js; echo "MYSQL_RUN1_EXIT=$?"; else node e2e/run2.js; echo "MYSQL_RUN2_EXIT=$?"; fi
pkill -f "php -S 127.0.0.1:8000" || true
pkill -f "next start" || true
pkill -f next-server || true
