#!/usr/bin/env bash
# Builds a throwaway database, loads the schema and seed, and runs the tests.
# Needs a reachable Postgres 15+ and psql. Uses the usual PG* environment variables
# (PGHOST, PGPORT, PGUSER). Usage: PGHOST=localhost PGUSER=postgres db/tests/run.sh
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
DB="${TEST_DB:-journal_test}"
P="psql -v ON_ERROR_STOP=1 -q"

$P -d postgres -c "drop database if exists $DB" -c "create database $DB" 2>&1 | grep -v NOTICE || true
$P -d "$DB" -c "do \$\$ begin if not exists (select from pg_roles where rolname = 'authenticated') then create role authenticated nologin; end if; end \$\$" 
for f in "$here"/../migrations/*.sql; do
  $P -d "$DB" -f "$f"
done
$P -d "$DB" -f "$here/10_rls_and_marks.sql" 2>&1 | grep -E 'NOTICE|ERROR|CONTEXT' | sed 's/^psql:[^ ]* //'
$P -d "$DB" -f "$here/20_learner_invites.sql" 2>&1 | grep -E 'NOTICE|ERROR|CONTEXT' | sed 's/^psql:[^ ]* //'
echo "All tests passed (any ERROR line above means a failure)."
