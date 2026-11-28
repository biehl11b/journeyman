#!/bin/bash
# Fresh local database + local Supabase stand-in + full click-through test of the app.
set -e
cd "$(dirname "$0")"
python3 ../app/build.py --test >/dev/null; python3 ../app/build.py >/dev/null
./run_tests.sh >/dev/null            # starts Postgres, loads schema, runs rule tests
P="psql -h /tmp/jm-pg/sock -p 5499 -U postgres -v ON_ERROR_STOP=1 -q"
$P -c "drop database if exists jm" -c "create database jm"
$P -d jm -f supabase_stub.sql; $P -d jm -f schema.sql
rm -f /tmp/jm-otp.json
pkill -f "local_supabase.py 8787" 2>/dev/null || true
python3 local_supabase.py 8787 > /tmp/jm-stub.log 2>&1 &
STUB=$!; sleep 1
node e2e.js; RC=$?
kill $STUB 2>/dev/null || true
exit $RC
