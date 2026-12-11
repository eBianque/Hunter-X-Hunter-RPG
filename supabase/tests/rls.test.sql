-- =============================================================================
-- Testes de RLS e de constraints. SÓ PARA BANCO LOCAL (ver rodar-testes-db.sh).
-- Cada asserção imprime "ok - ..." ou aborta com "FALHOU: ...".
-- =============================================================================
\set ON_ERROR_STOP 1
set client_min_messages = notice;

-- -----------------------------------------------------------------------------
-- Helpers de asserção (rodam com o papel de quem chama, então a RLS vale)
-- -----------------------------------------------------------------------------
create schema teste;
grant usage on schema teste to anon, authenticated;

create function teste.igual(obtido bigint, esperado bigint, descricao text)
returns void language plpgsql as $$
begin
  if obtido is distinct from esperado then
    raise exception 'FALHOU: % (esperado %, obtido %)', descricao, esperado, obtido;
  end if;
  raise notice 'ok - %', descricao;
end $$;

create function teste.texto_igual(obtido text, esperado text, descricao text)
returns void language plpgsql as $$
begin
  if obtido is distinct from esperado then
    raise exception 'FALHOU: % (esperado %, obtido %)', descricao, esperado, obtido;
  end if;
  raise notice 'ok - %', descricao;
end $$;

-- Executa o comando e espera um erro com o SQLSTATE dado.
create function teste.falha(comando text, estado text, descricao text)
returns void language plpgsql as $$
begin
  begin
    execute comando;
  exception when others then
    if sqlstate = estado then
      raise notice 'ok - %', descricao;
      return;
    end if;
    raise exception 'FALHOU: % (esperado erro %, veio %: %)', descricao, estado, sqlstate, sqlerrm;
  end;
  raise exception 'FALHOU: % (esperado erro %, mas o comando passou)', descricao, estado;
end $$;

-- Executa o comando e devolve quantas linhas ele afetou.
create function teste.linhas(comando text)
returns bigint language plpgsql as $$
declare n bigint;
begin
  execute comando;
  get diagnostics n = row_count;
  return n;
end $$;

grant execute on all functions in schema teste to anon, authenticated;

-- -----------------------------------------------------------------------------
-- Dados (como superusuário, sem RLS)
-- -----------------------------------------------------------------------------
insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-0000-0000-00000000000a', 'mestre@teste', '{"nome":"Mestre"}'),
  ('00000000-0000-0000-0000-00000000000b', 'jogador@teste', '{}'),
  ('00000000-0000-0000-0000-00000000000c', 'outro@teste', '{}');

select teste.igual((select count(*) from public.profiles), 3,
  'trigger cria um perfil para cada usuário do Auth');
select teste.texto_igual(
  (select papel from public.profiles where id = '00000000-0000-0000-0000-00000000000b'),
  'jogador', 'perfil novo nasce como jogador');
select teste.texto_igual(
  (select nome from public.profiles where id = '00000000-0000-0000-0000-00000000000a'),
  'Mestre', 'nome do perfil vem do metadata do Auth');

-- Promoção manual a mestre (é o que o README manda rodar no SQL Editor)
update public.profiles set papel = 'mestre'
 where id = '00000000-0000-0000-0000-00000000000a';

insert into public.rulesets (id, versao, dados, nota, ativo) values
  ('11111111-1111-1111-1111-111111111111', 1, '{"pericias":[]}', 'inicial', true),
  ('22222222-2222-2222-2222-222222222222', 2, '{"pericias":[]}', 'rascunho com nota secreta', false);

insert into public.paginas (slug, titulo, corpo, seccao, ordem, publico) values
  ('como-rolar', 'Como rolar', '1d100', 'sistema', 1, true),
  ('passo-a-passo-do-mestre', 'Passo a passo do mestre', '...', 'sistema', 2, false);

insert into public.fichas (id, tipo, nome, pericias) values
  ('33333333-3333-3333-3333-333333333333', 'npc', 'Capanga', '{"luta": 20}');

insert into public.organizacoes (nome) values ('Bando do Porto');

insert into public.paginas (slug, titulo, corpo, seccao, ordem, publico) values
  ('a-campanha', 'A campanha', 'o vilão é o irmão', 'campanha', 1, false);

insert into public.sessoes (numero, titulo, status, registro) values
  (1, 'O porto velho', 'jogada', '{"resumo": "segredo do mestre"}');

-- =============================================================================
-- ANÔNIMO
-- =============================================================================
reset role;
set request.jwt.claims = '';
set role anon;

select teste.igual((select count(*) from public.rulesets), 1,
  'anônimo lê só o ruleset ativo');
select teste.igual((select count(*) from public.paginas), 1,
  'anônimo lê só páginas públicas');
select teste.igual((select count(*) from public.fichas), 0,
  'anônimo não vê fichas');
select teste.igual((select count(*) from public.organizacoes), 0,
  'anônimo não vê organizações');
select teste.igual((select count(*) from public.sessoes), 0,
  'anônimo não vê sessões');
select teste.igual((select count(*) from public.paginas where seccao = 'campanha'), 0,
  'anônimo não vê a campanha enquanto ela é só do mestre');
select teste.igual((select count(*) from public.profiles), 0,
  'anônimo não vê perfis');
select teste.falha(
  $q$insert into public.paginas (slug, titulo, seccao) values ('x', 'x', 'mundo')$q$,
  '42501', 'anônimo não cria página');
select teste.falha(
  $q$insert into public.rulesets (versao, dados) values (99, '{}')$q$,
  '42501', 'anônimo não cria ruleset');
select teste.igual(teste.linhas($q$update public.paginas set titulo = 'hack'$q$), 0,
  'anônimo não altera página');

-- =============================================================================
-- JOGADOR (hoje: sem nenhuma ficha de jogador no banco)
-- =============================================================================
reset role;
set request.jwt.claims = '{"sub":"00000000-0000-0000-0000-00000000000b","role":"authenticated"}';
set role authenticated;

select teste.igual((select count(*) from public.fichas), 0,
  'política de jogador é inócua hoje: jogador não vê ficha nenhuma');
select teste.igual((select count(*) from public.profiles), 1,
  'jogador vê só o próprio perfil');
select teste.igual(
  teste.linhas($q$update public.profiles set papel = 'mestre'
                  where id = '00000000-0000-0000-0000-00000000000b'$q$), 0,
  'jogador não se promove a mestre');
select teste.igual((select count(*) from public.rulesets), 1,
  'jogador lê só o ruleset ativo');
select teste.igual((select count(*) from public.paginas), 1,
  'jogador lê só páginas públicas');
select teste.igual((select count(*) from public.organizacoes), 0,
  'jogador não vê organizações');
select teste.igual((select count(*) from public.sessoes), 0,
  'jogador não vê sessões');
select teste.falha(
  $q$insert into public.sessoes (numero) values (2)$q$,
  '42501', 'jogador não cria sessão');
select teste.falha(
  $q$insert into public.fichas (tipo, nome) values ('npc', 'Intruso')$q$,
  '42501', 'jogador não cria ficha');
select teste.falha(
  $q$insert into public.fichas (tipo, nome, dono_id)
     values ('jogador', 'Eu mesmo', '00000000-0000-0000-0000-00000000000b')$q$,
  '42501', 'jogador não cria nem a própria ficha de jogador');
select teste.falha(
  $q$insert into public.organizacoes (nome) values ('Seita')$q$,
  '42501', 'jogador não cria organização');
select teste.igual(teste.linhas($q$delete from public.fichas$q$), 0,
  'jogador não apaga fichas');

-- =============================================================================
-- JOGADOR (futuro: quando existir ficha de jogador)
-- =============================================================================
reset role;
insert into public.fichas (id, tipo, nome, dono_id) values
  ('44444444-4444-4444-4444-444444444444', 'jogador', 'Ficha do B',
   '00000000-0000-0000-0000-00000000000b'),
  ('55555555-5555-5555-5555-555555555555', 'jogador', 'Ficha do C',
   '00000000-0000-0000-0000-00000000000c');

set request.jwt.claims = '{"sub":"00000000-0000-0000-0000-00000000000b","role":"authenticated"}';
set role authenticated;

select teste.igual((select count(*) from public.fichas), 1,
  'jogador vê só a própria ficha de jogador');
select teste.igual(
  teste.linhas($q$update public.fichas set nome = 'Ficha do B (editada)'
                  where id = '44444444-4444-4444-4444-444444444444'$q$), 1,
  'jogador edita a própria ficha');
select teste.igual(
  teste.linhas($q$update public.fichas set nome = 'roubada'
                  where id = '55555555-5555-5555-5555-555555555555'$q$), 0,
  'jogador não edita ficha de outro jogador');
select teste.igual(
  teste.linhas($q$update public.fichas set nome = 'roubada'
                  where id = '33333333-3333-3333-3333-333333333333'$q$), 0,
  'jogador não edita NPC');
select teste.falha(
  $q$update public.fichas set tipo = 'npc'
     where id = '44444444-4444-4444-4444-444444444444'$q$,
  '42501', 'jogador não transforma a própria ficha em NPC');
select teste.falha(
  $q$update public.fichas set dono_id = '00000000-0000-0000-0000-00000000000c'
     where id = '44444444-4444-4444-4444-444444444444'$q$,
  '42501', 'jogador não passa a própria ficha para outro dono');

reset role;
delete from public.fichas where tipo = 'jogador';

-- =============================================================================
-- MESTRE
-- =============================================================================
set request.jwt.claims = '{"sub":"00000000-0000-0000-0000-00000000000a","role":"authenticated"}';
set role authenticated;

select teste.igual((select count(*) from public.profiles), 3,
  'mestre vê todos os perfis');
select teste.igual((select count(*) from public.rulesets), 2,
  'mestre vê todas as revisões do ruleset');
select teste.igual((select count(*) from public.paginas), 3,
  'mestre vê páginas públicas e privadas');
select teste.igual((select count(*) from public.sessoes), 1,
  'mestre vê as sessões');
select teste.igual(
  teste.linhas($q$insert into public.sessoes (numero, titulo, preparacao)
                  values (2, 'Convite do chefe', '{"objetivo": "jantar", "cenas": []}')$q$), 1,
  'mestre cria sessão');
select teste.igual(
  teste.linhas($q$update public.sessoes set status = 'jogada' where numero = 2$q$), 1,
  'mestre marca sessão como jogada');
select teste.igual(
  teste.linhas($q$update public.paginas set publico = true where slug = 'a-campanha'$q$), 1,
  'mestre publica a campanha');
select teste.igual((select count(*) from public.fichas), 1,
  'mestre vê as fichas');
select teste.igual((select count(*) from public.organizacoes), 1,
  'mestre vê as organizações');

select teste.igual(
  teste.linhas($q$insert into public.fichas (tipo, nome, pericias, habilidades)
                  values ('fera', 'Lobo de Neve', '{"forca": 30}', '["rasteira"]')$q$), 1,
  'mestre cria ficha');
select teste.igual(
  teste.linhas($q$update public.fichas set notas = 'anda em matilha'
                  where nome = 'Lobo de Neve'$q$), 1,
  'mestre edita ficha');
select teste.igual(
  teste.linhas($q$delete from public.fichas where nome = 'Lobo de Neve'$q$), 1,
  'mestre apaga ficha');
select teste.igual(
  teste.linhas($q$insert into public.organizacoes (nome) values ('Associação Hunter')$q$), 1,
  'mestre cria organização');
select teste.igual(
  teste.linhas($q$insert into public.paginas (slug, titulo, seccao)
                  values ('a-ilha-da-baleia', 'A ilha', 'mundo')$q$), 1,
  'mestre cria página');
select teste.igual(
  teste.linhas($q$insert into public.rulesets (versao, dados, nota)
                  values (3, '{}', 'nova revisão')$q$), 1,
  'mestre cria revisão do ruleset');
select teste.falha(
  $q$update public.rulesets set ativo = true where versao = 2$q$,
  '23505', 'nunca há dois rulesets ativos ao mesmo tempo');
select teste.igual(
  teste.linhas($q$update public.profiles set nome = 'Jogador B'
                  where id = '00000000-0000-0000-0000-00000000000b'$q$), 1,
  'mestre altera perfil de outro usuário');

-- =============================================================================
-- CONSTRAINTS: a ficha só guarda escolhas, nunca valores derivados
-- =============================================================================
select teste.falha(
  $q$insert into public.fichas (tipo, nome, pericias) values ('npc', 'X', '{"forca": "45"}')$q$,
  '23514', 'pontos de perícia têm que ser número');
select teste.falha(
  $q$insert into public.fichas (tipo, nome, pericias) values ('npc', 'X', '{"forca": -5}')$q$,
  '23514', 'pontos de perícia não podem ser negativos');
select teste.falha(
  $q$insert into public.fichas (tipo, nome, pericias) values ('npc', 'X', '{"forca": 2.5}')$q$,
  '23514', 'pontos de perícia são inteiros');
select teste.falha(
  $q$insert into public.fichas (tipo, nome, pericias)
     values ('npc', 'X', '{"forca": {"total": 45, "dificil": 22}}')$q$,
  '23514', 'não dá para guardar total/Difícil dentro do mapa de pontos');
select teste.falha(
  $q$insert into public.fichas (tipo, nome, pericias_nen) values ('npc', 'X', '[10, 20]')$q$,
  '23514', 'pontos de Nen são um mapa, não uma lista');
select teste.falha(
  $q$insert into public.fichas (tipo, nome, habilidades) values ('npc', 'X', '[1, 2]')$q$,
  '23514', 'habilidades são ids (texto)');
select teste.falha(
  $q$insert into public.fichas (tipo, nome) values ('chefe', 'X')$q$,
  '23514', 'tipo de ficha só npc, fera ou jogador');
select teste.falha(
  $q$insert into public.fichas (tipo, nome) values ('npc', '   ')$q$,
  '23514', 'ficha precisa de nome');
select teste.falha(
  $q$insert into public.paginas (slug, titulo, seccao) values ('Com Espaço', 'x', 'mundo')$q$,
  '23514', 'slug de página é kebab-case');
select teste.falha(
  $q$insert into public.paginas (slug, titulo, seccao) values ('notas', 'x', 'rascunho')$q$,
  '23514', 'seção de página só mundo, sistema ou campanha');
select teste.falha(
  $q$insert into public.sessoes (numero, status) values (9, 'adiada')$q$,
  '23514', 'sessão só planejada ou jogada');
select teste.falha(
  $q$insert into public.sessoes (numero, registro) values (9, '["solto"]')$q$,
  '23514', 'registro da sessão é um objeto');

reset role;

-- =============================================================================
-- Revisão do sistema e restauração de backup (funções)
-- =============================================================================
set request.jwt.claims = '';
set role anon;
select teste.falha(
  $q$select public.aplicar_revisao('{"x":1}', 'n')$q$,
  '42501', 'anônimo não aplica revisão');
select teste.falha(
  $q$select public.restaurar_backup('{"formato":"hxh-backup"}')$q$,
  '42501', 'anônimo não restaura backup');
reset role;
set request.jwt.claims = '{"sub":"00000000-0000-0000-0000-00000000000b","role":"authenticated"}';
set role authenticated;
select teste.falha(
  $q$select public.aplicar_revisao('{"x":1}', 'n')$q$,
  '42501', 'jogador não aplica revisão');
select teste.falha(
  $q$select public.restaurar_backup('{"formato":"hxh-backup","rulesets":[],"fichas":[],"organizacoes":[],"paginas":[]}')$q$,
  '42501', 'jogador não restaura backup');
reset role;
set request.jwt.claims = '{"sub":"00000000-0000-0000-0000-00000000000a","role":"authenticated"}';
set role authenticated;
select teste.igual(
  (select versao from public.aplicar_revisao((select dados from public.rulesets where ativo), 'revisão de teste'))::bigint,
  (select max(versao) + 1 from public.rulesets)::bigint - 1 + 1,
  'mestre aplica revisão e ganha a versão seguinte');
select teste.igual((select count(*) from public.rulesets where ativo), 1,
  'depois da revisão continua havendo um ruleset ativo só');
select teste.igual((select count(*) from public.rulesets where ativo and nota = 'revisão de teste'), 1,
  'o ativo é a revisão nova');
select teste.falha(
  $q$select public.aplicar_revisao('[1]', 'n')$q$,
  '22023', 'revisão precisa ser objeto');
select teste.falha(
  $q$select public.restaurar_backup('{"formato":"outro"}')$q$,
  '22023', 'restauração recusa o que não é backup do site');
select teste.igual(
  ((public.restaurar_backup($j${
    "formato": "hxh-backup",
    "rulesets": [{"id": "11111111-1111-4111-8111-111111111111", "versao": 1, "dados": {"a": 1}, "nota": "", "ativo": true}],
    "paginas": [{"slug": "so-esta", "titulo": "Só esta", "corpo": "x", "seccao": "mundo", "ordem": 1, "publico": true}],
    "fichas": [{"id": "22222222-2222-4222-8222-222222222222", "tipo": "npc", "nome": "Restaurado",
                "ruleset_id": "11111111-1111-4111-8111-111111111111", "pericias": {"luta": 10}, "tags": ["a", "b"]}],
    "organizacoes": [],
    "sessoes": [{"numero": 1, "titulo": "Volta", "data": "2026-12-01", "status": "jogada"}]
  }$j$::jsonb)) ->> 'fichas')::bigint, 1,
  'mestre restaura backup');
select teste.igual((select count(*) from public.paginas), 1, 'restauração trocou as páginas');
select teste.igual((select count(*) from public.rulesets where ativo), 1, 'restauração manteve um ativo');
select teste.igual((select count(*) from public.fichas where tags = array['a', 'b'] and ruleset_id is not null), 1,
  'restauração converteu tags e manteve a referência ao ruleset');
select teste.igual((select count(*) from public.sessoes where data = '2026-12-01'), 1, 'restauração trouxe a sessão');
reset role;

-- =============================================================================
-- Gatilho de perfil: ninguém chama por RPC, mas ele continua disparando
-- =============================================================================
create role teste_auth nologin;
grant usage on schema auth, public to teste_auth;
grant insert on auth.users to teste_auth;
set role teste_auth;
insert into auth.users (id, email) values ('00000000-0000-0000-0000-0000000000ff', 'gatilho@teste');
reset role;
select teste.igual(
  (select count(*) from public.profiles where id = '00000000-0000-0000-0000-0000000000ff'), 1,
  'usuário novo ganha perfil mesmo sem EXECUTE público no gatilho');
set role anon;
select teste.falha(
  $q$select public.criar_profile_para_novo_usuario()$q$,
  '42501', 'anônimo não chama a função do gatilho');
reset role;
set request.jwt.claims = '{"sub":"00000000-0000-0000-0000-00000000000b","role":"authenticated"}';
set role authenticated;
select teste.falha(
  $q$select public.criar_profile_para_novo_usuario()$q$,
  '42501', 'usuário logado não chama a função do gatilho');
reset role;
\echo
\echo 'TODOS OS TESTES DE BANCO PASSARAM'
