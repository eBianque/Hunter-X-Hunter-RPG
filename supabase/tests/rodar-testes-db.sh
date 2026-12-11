#!/usr/bin/env bash
# Sobe um Postgres descartável, aplica o shim do Supabase + todas as migrações
# e roda os testes de RLS. Precisa dos binários do Postgres (initdb, pg_ctl,
# psql) no PATH ou em PG_BIN. Não toca no seu projeto Supabase.
#
#   bash supabase/tests/rodar-testes-db.sh
set -euo pipefail

RAIZ="$(cd "$(dirname "$0")/../.." && pwd)"
PG_BIN="${PG_BIN:-$(pg_config --bindir 2>/dev/null || echo /usr/lib/postgresql/16/bin)}"
DADOS="$(mktemp -d)"
SOCK="$(mktemp -d)"
PORTA="${PORTA:-54329}"

limpar() {
  "$PG_BIN/pg_ctl" -D "$DADOS" -m immediate stop >/dev/null 2>&1 || true
  rm -rf "$DADOS" "$SOCK"
}
trap limpar EXIT

"$PG_BIN/initdb" -D "$DADOS" -U postgres --auth=trust -E UTF8 --locale=C.UTF-8 >/dev/null
"$PG_BIN/pg_ctl" -D "$DADOS" -o "-k $SOCK -p $PORTA -c listen_addresses=''" -w start >/dev/null

PSQL=("$PG_BIN/psql" -h "$SOCK" -p "$PORTA" -U postgres -v ON_ERROR_STOP=1 -q)
"${PSQL[@]}" -d postgres -c "create database teste;"

"${PSQL[@]}" -d teste -f "$RAIZ/supabase/tests/shim_supabase_local.sql"
for m in "$RAIZ"/supabase/migrations/*.sql; do
  echo "aplicando $(basename "$m")"
  "${PSQL[@]}" -d teste -f "$m"
done
SAIDA="$(mktemp)"
set +e
"${PSQL[@]}" -d teste -t -f "${TESTES:-$RAIZ/supabase/tests/rls.test.sql}" >"$SAIDA" 2>&1
STATUS=$?
set -e
sed -e 's/^psql:[^:]*:[0-9]*: //' -e 's/^NOTICE:  //' -e 's/^ERROR:  /ERRO: /' "$SAIDA" | grep -v '^[[:space:]]*$' || true
rm -f "$SAIDA"
exit $STATUS
