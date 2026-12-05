#!/usr/bin/env bash
set -u
export PATH=$HOME/bin:$PATH LD_LIBRARY_PATH=$HOME/my/libs
M=$(ls -d ~/my/mysql-8.4.6*/ | head -1)
MY="$M/bin/mysql --no-defaults -uroot -S /tmp/my.sock"
$MY -e "DROP DATABASE IF EXISTS autoluxe_load; CREATE DATABASE autoluxe_load;" || exit 1
cd /downloads/carshop/backend || exit 1
export DB_CONNECTION=mysql DB_HOST=127.0.0.1 DB_PORT=3308 DB_USERNAME=root DB_PASSWORD= DB_DATABASE=autoluxe_load
php artisan migrate:fresh --seed --force >/tmp/load_seed.log 2>&1 || { echo SEED_FAILED; exit 1; }
PHP_CLI_SERVER_WORKERS=8 php -S 127.0.0.1:8000 -t public public/index.php >/tmp/load_api.log 2>&1 &
cd /downloads/carshop/frontend || exit 1
NODE_ENV=production npx next start -p 3000 >/tmp/load_next.log 2>&1 &
sleep 8
cd /downloads/carshop || exit 1
SLUG=$(curl -s "http://127.0.0.1:8000/api/v1/cars" | node -e 'let d="";process.stdin.on("data",c=>d+=c).on("end",()=>console.log(JSON.parse(d).data[0].slug))')
echo "slug=$SLUG"
node e2e/load.js "http://127.0.0.1:8000/api/v1/cars?page=1&per_page=12" 110 10 api-listing
sleep 62
node e2e/load.js "http://127.0.0.1:8000/api/v1/cars/$SLUG" 110 10 api-detail
sleep 62
node e2e/load.js "http://127.0.0.1:3000/cars" 60 6 ssr-listing
pkill -f "php -[S] 127.0.0.1:8000" || true
pkill -f "next-serve[r]" || true
echo LOAD_DONE
