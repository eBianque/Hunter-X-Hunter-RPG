-- Aplica o seed duas vezes (tem que ser idempotente) e confere o que cada
-- papel enxerga. Roda com: TESTES=supabase/tests/seed.test.sql bash supabase/tests/rodar-testes-db.sh
\set ON_ERROR_STOP 1
set client_min_messages = notice;

create schema teste;
create function teste.igual(obtido bigint, esperado bigint, descricao text)
returns void language plpgsql as $$
begin
  if obtido is distinct from esperado then
    raise exception 'FALHOU: % (esperado %, obtido %)', descricao, esperado, obtido;
  end if;
  raise notice 'ok - %', descricao;
end $$;
grant usage on schema teste to anon, authenticated;
grant execute on all functions in schema teste to anon, authenticated;

\ir ../seed/seed.sql
\ir ../seed/seed.sql

select teste.igual((select count(*) from public.rulesets), 1, 'um ruleset, mesmo rodando o seed duas vezes');
select teste.igual((select count(*) from public.rulesets where ativo), 1, 'o ruleset do seed é o ativo');
select teste.igual((select count(*) from public.paginas), 13, '13 páginas');
select teste.igual((select count(*) from public.paginas where not publico), 1, 'só a campanha é privada');
select teste.igual((select count(*) from public.fichas), 6, '6 fichas de exemplo');
select teste.igual((select count(*) from public.organizacoes), 1, '1 organização');
select teste.igual((select count(*) from public.sessoes), 2, '2 sessões');

set role anon;
select teste.igual((select count(*) from public.rulesets), 1, 'anônimo lê o ruleset ativo');
select teste.igual((select count(*) from public.paginas), 12, 'anônimo lê as 12 páginas públicas');
select teste.igual((select count(*) from public.fichas), 0, 'anônimo não lê fichas');
select teste.igual((select count(*) from public.sessoes), 0, 'anônimo não lê sessões');
reset role;

-- Impressão digital para comparar com o banco de verdade depois do seed.
select 'digital ' || md5(string_agg(x, '|' order by x)) from (
  select md5(dados::text) as x from public.rulesets
  union all select md5(slug || titulo || corpo || seccao || ordem || publico) from public.paginas
  union all select md5(id::text || nome || pericias::text || pericias_nen::text || habilidades::text || extra::text || notas || array_to_string(tags, ',')) from public.fichas
  union all select md5(nome || membros::text || segredos) from public.organizacoes
  union all select md5(titulo || preparacao::text || registro::text) from public.sessoes
) t;
\echo 'TODOS OS TESTES DE BANCO PASSARAM'
