#!/usr/bin/env bash
# Sobe um Postgres local (porta 54330) com o shim do Supabase, as migrações e o
# seed do projeto, mais um mestre e um jogador de teste. Rode como postgres.
set -euo pipefail
PROJ="$(cd "$(dirname "$0")/.." && pwd)"
DIR=/tmp/hxh-pg
BIN=$(dirname "$(ls /usr/lib/postgresql/*/bin/initdb | tail -1)")
"$BIN/pg_ctl" -D "$DIR" stop -m fast >/dev/null 2>&1 || true
rm -rf "$DIR"
"$BIN/initdb" -D "$DIR" -U postgres -A trust >/dev/null
"$BIN/pg_ctl" -D "$DIR" -o "-p 54330 -k /tmp" -l /tmp/hxh-pg.log start >/dev/null
P="psql -h 127.0.0.1 -p 54330 -U postgres -v ON_ERROR_STOP=1 -q"
$P -f "$PROJ/supabase/tests/shim_supabase_local.sql"
for m in "$PROJ"/supabase/migrations/*.sql; do $P -f "$m"; done
$P -f "$PROJ/supabase/seed/seed.sql"
$P <<'SQL'
insert into auth.users (id, email) values
  ('00000000-0000-4000-8000-0000000000aa', 'mestre@teste'),
  ('00000000-0000-4000-8000-0000000000bb', 'jogador@teste');
update public.profiles set papel = 'mestre', nome = 'Mestre de Teste' where id = '00000000-0000-4000-8000-0000000000aa';
SQL
echo "banco pronto: $($P -t -c "select count(*) from public.fichas") fichas"
