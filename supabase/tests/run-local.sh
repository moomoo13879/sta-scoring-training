#!/usr/bin/env bash
# Builds a throwaway PostgreSQL database, applies every migration on top of a
# small Supabase stand-in, and runs the security policy tests.
# Needs PostgreSQL 15+ binaries on PATH (initdb, pg_ctl, psql).
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
root="$(cd "$here/../.." && pwd)"
pgbin="${PGBIN:-$(dirname "$(command -v initdb || ls -d /usr/lib/postgresql/*/bin/initdb | tail -1)")}"
tmp="$(mktemp -d)"
trap '"$pgbin/pg_ctl" -D "$tmp/data" stop -m fast >/dev/null 2>&1 || true; rm -rf "$tmp"' EXIT
"$pgbin/initdb" -D "$tmp/data" -U postgres -A trust >/dev/null
"$pgbin/pg_ctl" -D "$tmp/data" -o "-k $tmp -p 54329 -h ''" -l "$tmp/log" start >/dev/null
psql_run() { psql -h "$tmp" -p 54329 -U postgres -d postgres -v ON_ERROR_STOP=1 -q "$@"; }
psql_run -f "$here/00_stub_supabase.sql"
for m in "$root"/supabase/migrations/*.sql; do psql_run -f "$m"; done
psql_run -f "$here/10_rls_test.sql"
