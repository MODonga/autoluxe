#!/usr/bin/env bash
# Boots API + frontend, runs the browser end-to-end scripts, tears everything down.
# Installs the browser driver if it is missing, and exits non-zero if any suite fails, so it can
# be trusted from a fresh clone and from CI.
set -uo pipefail
export PATH=~/bin:$PATH
ROOT="$(cd "$(dirname "$0")" && pwd)"
fails=0

cleanup() {
  pkill -f "php -S 127.0.0.1:8000" 2>/dev/null
  pkill -f "next start" 2>/dev/null
  pkill -f next-server 2>/dev/null
}
trap cleanup EXIT

# The browser driver lives in its own package; a fresh clone has no node_modules for it.
if [ ! -d "$ROOT/e2e/node_modules/puppeteer-core" ]; then
  echo "== installing the browser driver (e2e npm ci)"
  ( cd "$ROOT/e2e" && npm ci >/tmp/e2e-npm.log 2>&1 ) || { echo "FAIL e2e npm ci, see /tmp/e2e-npm.log"; exit 1; }
fi

echo "== database"
( cd "$ROOT/backend" && php artisan migrate:fresh --seed --force >/dev/null ) || { echo "FAIL migrate"; exit 1; }

echo "== servers"
( cd "$ROOT/backend" && php -S 127.0.0.1:8000 -t public public/index.php >/tmp/api.log 2>&1 & )
( cd "$ROOT/frontend" && npm run build >/tmp/next-build.log 2>&1 ) || { echo "FAIL build, see /tmp/next-build.log"; exit 1; }
( cd "$ROOT/frontend" && npx next start -p 3000 >/tmp/next.log 2>&1 & )
for _ in $(seq 1 60); do curl -sf -o /dev/null http://127.0.0.1:3000/ && break; sleep 1; done

for suite in run run2; do
  echo "== $suite"
  node "$ROOT/e2e/$suite.js" > "/tmp/e2e-$suite.log" 2>&1
  code=$?
  if [ $code -ne 0 ] || grep -qE '^(FAIL|E2E2 ISSUES|PROBLEMS: \[$)' "/tmp/e2e-$suite.log"; then
    echo "FAIL $suite (exit $code)"; tail -12 "/tmp/e2e-$suite.log"; fails=$((fails + 1))
  else
    echo "PASS $suite"; tail -2 "/tmp/e2e-$suite.log"
  fi
done

if [ $fails -eq 0 ]; then echo "E2E GREEN"; else echo "E2E FAILURES: $fails"; fi
exit $fails
