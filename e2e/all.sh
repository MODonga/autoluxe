#!/usr/bin/env bash
# Runs every browser suite, each one against a database migrated and seeded from scratch, so no
# suite depends on another having run first. Any non-zero exit or any FAIL line fails the run.
# Usage: ./e2e/all.sh [suite ...]   (default: run run2 twofa ui-audit ui-quality)
set -u
export PATH=$HOME/bin:$PATH
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
SUITES=("$@"); [ ${#SUITES[@]} -eq 0 ] && SUITES=(run run2 twofa ui-audit ui-quality)
fails=0
for s in "${SUITES[@]}"; do
  echo "== $s on a fresh database"
  ( cd "$ROOT/backend" && php artisan migrate:fresh --seed --force >/tmp/e2e-migrate.log 2>&1 ) || { echo "FAIL $s: migrate failed"; tail -5 /tmp/e2e-migrate.log; fails=$((fails+1)); continue; }
  ( cd "$ROOT/backend" && php -S 127.0.0.1:8000 -t public public/index.php >/tmp/e2e-api.log 2>&1 & echo $! >/tmp/e2e-api.pid )
  ( cd "$ROOT/frontend" && npx next start -p 3000 >/tmp/e2e-next.log 2>&1 & echo $! >/tmp/e2e-next.pid )
  for _ in $(seq 1 40); do curl -sf -o /dev/null http://127.0.0.1:3000/ && break; sleep 1; done
  node "$ROOT/e2e/$s.js" > "/tmp/e2e-$s.log" 2>&1; code=$?
  kill "$(cat /tmp/e2e-api.pid)" "$(cat /tmp/e2e-next.pid)" 2>/dev/null; sleep 1
  if [ $code -ne 0 ] || grep -qE '^(FAIL|E2E2 ISSUES|UI AUDIT FAILURES)' "/tmp/e2e-$s.log"; then
    echo "FAIL $s (exit $code)"; tail -12 "/tmp/e2e-$s.log"; fails=$((fails+1))
  else
    echo "PASS $s"; tail -2 "/tmp/e2e-$s.log"
  fi
done
if [ $fails -eq 0 ]; then echo "ALL E2E GREEN"; else echo "E2E FAILURES: $fails"; fi
exit $fails
