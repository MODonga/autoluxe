#!/usr/bin/env bash
# Verifies the app on a real MySQL-compatible server (MariaDB tarball in ~/mdb), including a true parallel reservation race.
set -u
export PATH=~/bin:$PATH
ROOT="$(cd "$(dirname "$0")" && pwd)"
B=$(ls -d ~/mdb/mariadb-*/ | head -1)
$B/bin/mariadbd-safe --no-defaults --datadir=$HOME/mdb/data --basedir=$B --socket=/tmp/mdb.sock --port=3307 --bind-address=127.0.0.1 >/tmp/mdb.log 2>&1 </dev/null &
for i in $(seq 1 30); do $B/bin/mariadb --no-defaults -uroot -S /tmp/mdb.sock -e 'select 1' >/dev/null 2>&1 && break; sleep 1; done
$B/bin/mariadb --no-defaults -uroot -S /tmp/mdb.sock -e "CREATE DATABASE IF NOT EXISTS autoluxe_test; DROP DATABASE IF EXISTS autoluxe_race; CREATE DATABASE autoluxe_race;"
export DB_CONNECTION=mysql DB_HOST=127.0.0.1 DB_PORT=3307 DB_USERNAME=root DB_PASSWORD=
cd "$ROOT/backend"
echo "== PHPUnit on MySQL-compatible server =="
DB_DATABASE=autoluxe_test php artisan test 2>&1 | tail -6
echo "== Parallel reservation race =="
export DB_DATABASE=autoluxe_race
php artisan migrate:fresh --seed --force >/dev/null 2>&1
php artisan tinker --execute='
foreach (range(1,12) as $i) { $u = App\Models\User::factory()->create(["email"=>"racer$i@example.com"]); file_put_contents("/tmp/race_tok_$i", $u->createToken("t")->plainTextToken); }
echo App\Models\Car::where("status","available")->first()->id;' 2>/dev/null | tail -1 > /tmp/race_car
CAR=$(cat /tmp/race_car)
PHP_CLI_SERVER_WORKERS=12 php -S 127.0.0.1:8001 -t public public/index.php >/tmp/api2.log 2>&1 &
sleep 2
PIDS=""
for i in $(seq 1 12); do
  ( curl -s -o /tmp/race_out_$i -w "%{http_code}\n" -X POST http://127.0.0.1:8001/api/v1/orders -H "Authorization: Bearer $(cat /tmp/race_tok_$i)" -H 'Accept: application/json' -H 'Content-Type: application/json' \
    -d "{\"car_id\":$CAR,\"billing_name\":\"R$i\",\"billing_address\":\"1 St\",\"billing_city\":\"Austin\",\"billing_postal\":\"73301\",\"billing_country\":\"US\"}" > /tmp/race_code_$i ) &
  PIDS="$PIDS $!"
done
wait $PIDS
echo "status codes: $(cat /tmp/race_code_* | sort | uniq -c | tr '\n' ' ')"
echo "orders created for the car: $(php artisan tinker --execute='echo App\Models\Order::where("car_id",'$CAR')->count();' 2>/dev/null | tail -1)"
pkill -f "php -S" ; $B/bin/mariadb-admin --no-defaults -uroot -S /tmp/mdb.sock shutdown
