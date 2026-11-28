#!/bin/bash
# Starts a local test database if needed, loads the schema fresh, and runs every rule test.
set -e
R=/tmp/jm-pg; BIN=/usr/lib/postgresql/16/bin
if ! su postgres -c "$BIN/pg_ctl -D $R/data status" >/dev/null 2>&1; then
  rm -f $R/sock/.s.PGSQL.5499* $R/data/postmaster.pid
  if ! [ -f $R/data/PG_VERSION ]; then
    rm -rf $R; mkdir -p $R/data $R/sock; chown -R postgres $R; chmod 755 $R
    su postgres -c "$BIN/initdb -D $R/data -A trust >/dev/null"
  fi
  su postgres -c "$BIN/pg_ctl -D $R/data -o '-k $R/sock -p 5499 -c listen_addresses=' -l $R/log start >/dev/null"
  sleep 2
fi
P="psql -h $R/sock -p 5499 -U postgres -v ON_ERROR_STOP=1 -q"
$P -c "drop database if exists jm" -c "create database jm"
$P -d jm -f "$(dirname "$0")/supabase_stub.sql"
$P -d jm -f "$(dirname "$0")/schema.sql"
python3 "$(dirname "$0")/test_rules.py"
