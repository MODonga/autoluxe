#!/usr/bin/env bash
# Verifies the app on real Oracle MySQL 8.4.6 (tarball in ~/my): migrations, PHPUnit, parallel race, browser E2E.
# Usage: ./scripts_mysql8_check.sh [tests|race|e2e]
set -u
export PATH=~/bin:$PATH LD_LIBRARY_PATH=$HOME/my/libs
ROOT="$(cd "$(dirname "$0")" && pwd)"
M=$(ls -d ~/my/mysql-8.4.6*/ | head -1)
MY="$M/bin/mysql --no-defaults -uroot -S /tmp/my.sock"
if ! $M/bin/mysqladmin --no-defaults -uroot -S /tmp/my.sock ping >/dev/null 2>&1; then
  setsid nohup $M/bin/mysqld --no-defaults --datadir=$HOME/my/data --basedir=$M --socket=/tmp/my.sock --port=3308 --bind-address=127.0.0.1 --mysqlx=OFF >/tmp/my.log 2>&1 </dev/null &
  for i in $(seq 1 40); do $MY -e 'select 1' >/dev/null 2>&1 && break; sleep 1; done
fi
$MY -e "select version();" | tail -1
export DB_CONNECTION=mysql DB_HOST=127.0.0.1 DB_PORT=3308 DB_USERNAME=root DB_PASSWORD=
cd "$ROOT/backend"
case "${1:-all}" in
tests|all)
  $MY -e "DROP DATABASE IF EXISTS autoluxe_test; CREATE DATABASE autoluxe_test;"
  echo "== migrations + PHPUnit on MySQL 8.4 =="; DB_DATABASE=autoluxe_test php artisan test 2>&1 | tail -4;;&
race|all)
  $MY -e "DROP DATABASE IF EXISTS autoluxe_race; CREATE DATABASE autoluxe_race;"; export DB_DATABASE=autoluxe_race
  php artisan migrate:fresh --seed --force >/dev/null 2>&1 && echo "migrate:fresh --seed OK"
  php artisan tinker --execute='foreach (range(1,12) as $i) { $u = App\Models\User::factory()->create(["email"=>"racer$i@example.com"]); file_put_contents("/tmp/race_tok_$i", $u->createToken("t")->plainTextToken); } echo App\Models\Car::where("status","available")->first()->id;' 2>/dev/null | tail -1 > /tmp/race_car
  CAR=$(cat /tmp/race_car); rm -f /tmp/race_code_*
  PHP_CLI_SERVER_WORKERS=12 php -S 127.0.0.1:8001 -t public public/index.php >/tmp/api2.log 2>&1 &
  sleep 2; PIDS=""
  for i in $(seq 1 12); do
    ( curl -s -w "%{http_code}\n" -o /dev/null -X POST http://127.0.0.1:8001/api/v1/orders -H "Authorization: Bearer $(cat /tmp/race_tok_$i)" -H 'Accept: application/json' -H 'Content-Type: application/json' \
      -d "{\"car_id\":$CAR,\"billing_name\":\"R$i\",\"billing_address\":\"1 St\",\"billing_city\":\"Austin\",\"billing_postal\":\"73301\",\"billing_country\":\"US\"}" > /tmp/race_code_$i ) &
    PIDS="$PIDS $!"
  done
  wait $PIDS
  echo "== race: status codes: $(cat /tmp/race_code_* | sort | uniq -c | tr '\n' ' ')"
  echo "orders for the car: $(php artisan tinker --execute='echo App\Models\Order::where("car_id",'$CAR')->count();' 2>/dev/null | tail -1)"
  pkill -f "php -S" ;;&
e2e)
  $MY -e "DROP DATABASE IF EXISTS autoluxe_e2e; CREATE DATABASE autoluxe_e2e;"; export DB_DATABASE=autoluxe_e2e
  php artisan migrate:fresh --seed --force >/dev/null 2>&1
  php -S 127.0.0.1:8000 -t public public/index.php >/tmp/api.log 2>&1 &
  cd "$ROOT/frontend"; [ -d .next ] || npm run build >/tmp/next-build.log 2>&1
  npx next start -p 3000 >/tmp/next.log 2>&1 &
  sleep 4; cd "$ROOT"; node e2e/run.js 2>&1 | tail -25; node e2e/run2.js 2>&1 | tail -15
  pkill -f "php -S"; pkill -f "next start"; pkill -f next-server;;
esac
