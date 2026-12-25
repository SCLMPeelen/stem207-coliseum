#!/usr/bin/env bash
# Makes the test Postgres that tests/run.sh uses (user pgt, port 5433, database s207). Run as root, from the repo folder.
set -euo pipefail
BIN=/usr/lib/postgresql/16/bin
[ -x "$BIN/initdb" ] || { apt-get update -qq && apt-get install -y -qq postgresql-16; }
id pgt >/dev/null 2>&1 || useradd -m pgt
[ -d /home/pgt/pgdata ] || su pgt -c "$BIN/initdb -D /home/pgt/pgdata -U postgres -A trust" >/dev/null
rm -f /tmp/pg.log
su pgt -c "$BIN/pg_ctl -D /home/pgt/pgdata -o '-p 5433 -k /tmp' -l /tmp/pg.log -w start" >/dev/null
DB="psql -X -q -h /tmp -p 5433 -U postgres -v ON_ERROR_STOP=1"
$DB -c "drop database if exists s207" -c "create database s207"
$DB -d s207 -f tests/backend/supabase_stubs.sql -f supabase/schema.sql 2>/dev/null >/dev/null
for f in $(ls supabase/update-*.sql | sort -V); do $DB -d s207 -f "$f" >/dev/null 2>&1; done
su pgt -c "$BIN/pg_ctl -D /home/pgt/pgdata -w stop" >/dev/null
echo "Test database ready."
