-- =============================================================================
-- Operações que precisam acontecer inteiras ou não acontecer:
--
--   aplicar_revisao(dados, nota): grava a nova versão do ruleset como ativa e
--     desativa a anterior na mesma transação (nunca fica sem ruleset ativo).
--   restaurar_backup(backup): troca tudo pelo conteúdo de um backup do site.
--
-- As duas rodam com o papel de quem chama (SECURITY INVOKER): além da checagem
-- de mestre aqui dentro, a RLS de cada tabela continua valendo.
-- =============================================================================

create or replace function public.aplicar_revisao(p_dados jsonb, p_nota text)
returns public.rulesets
language plpgsql
security invoker
set search_path = ''
as $$
declare
  nova public.rulesets;
begin
  if not (select public.is_mestre()) then
    raise exception 'só o mestre altera o sistema' using errcode = '42501';
  end if;
  if jsonb_typeof(p_dados) is distinct from 'object' then
    raise exception 'o ruleset precisa ser um objeto JSON' using errcode = '22023';
  end if;

  update public.rulesets set ativo = false where ativo;
  insert into public.rulesets (versao, dados, nota, ativo)
  values (
    (select coalesce(max(versao), 0) + 1 from public.rulesets),
    p_dados,
    coalesce(p_nota, ''),
    true
  )
  returning * into nova;
  return nova;
end;
$$;

create or replace function public.restaurar_backup(p_backup jsonb)
returns jsonb
language plpgsql
security invoker
set search_path = ''
as $$
declare
  c text;
begin
  if not (select public.is_mestre()) then
    raise exception 'só o mestre restaura backup' using errcode = '42501';
  end if;
  if p_backup ->> 'formato' is distinct from 'hxh-backup' then
    raise exception 'isso não é um backup do site' using errcode = '22023';
  end if;
  foreach c in array array['rulesets', 'fichas', 'organizacoes', 'paginas'] loop
    if jsonb_typeof(p_backup -> c) is distinct from 'array' then
      raise exception 'o backup não tem a lista %', c using errcode = '22023';
    end if;
  end loop;

  -- Apaga dos dependentes para os independentes. "where true" porque o
  -- Supabase recusa DELETE sem WHERE.
  if p_backup ? 'sessoes' then
    delete from public.sessoes where true;
  end if;
  delete from public.organizacoes where true;
  delete from public.fichas where true;
  delete from public.paginas where true;
  delete from public.rulesets where true;

  insert into public.rulesets (id, versao, dados, nota, criado_em, ativo)
  select coalesce(id, gen_random_uuid()), versao, dados, coalesce(nota, ''),
         coalesce(criado_em, now()), coalesce(ativo, false)
  from jsonb_populate_recordset(null::public.rulesets, p_backup -> 'rulesets');

  insert into public.paginas (id, slug, titulo, corpo, seccao, ordem, publico, criado_em, atualizado_em)
  select coalesce(id, gen_random_uuid()), slug, titulo, coalesce(corpo, ''), seccao,
         coalesce(ordem, 0), coalesce(publico, true), coalesce(criado_em, now()), coalesce(atualizado_em, now())
  from jsonb_populate_recordset(null::public.paginas, p_backup -> 'paginas');

  insert into public.fichas (id, tipo, nome, dono_id, ruleset_id, origem_id, tipo_nen_id, nao_desperto,
                             pericias, pericias_nen, habilidades, hatsu, extra, nivel_ameaca, tags, notas,
                             publico, criado_em, atualizado_em)
  select coalesce(id, gen_random_uuid()), tipo, nome, dono_id,
         case when ruleset_id in (select r.id from public.rulesets r) then ruleset_id end,
         origem_id, tipo_nen_id, coalesce(nao_desperto, false),
         coalesce(pericias, '{}'::jsonb), coalesce(pericias_nen, '{}'::jsonb), coalesce(habilidades, '[]'::jsonb),
         coalesce(hatsu, '[]'::jsonb), coalesce(extra, '{}'::jsonb), nivel_ameaca, coalesce(tags, '{}'::text[]),
         coalesce(notas, ''), coalesce(publico, false), coalesce(criado_em, now()), coalesce(atualizado_em, now())
  from jsonb_populate_recordset(null::public.fichas, p_backup -> 'fichas');

  insert into public.organizacoes (id, nome, resumo, objetivos, segredos, membros, publico, criado_em, atualizado_em)
  select coalesce(id, gen_random_uuid()), nome, coalesce(resumo, ''), coalesce(objetivos, ''), coalesce(segredos, ''),
         coalesce(membros, '[]'::jsonb), coalesce(publico, false), coalesce(criado_em, now()), coalesce(atualizado_em, now())
  from jsonb_populate_recordset(null::public.organizacoes, p_backup -> 'organizacoes');

  if p_backup ? 'sessoes' then
    insert into public.sessoes (id, numero, titulo, data, status, preparacao, registro, criado_em, atualizado_em)
    select coalesce(id, gen_random_uuid()), numero, coalesce(titulo, ''), data, coalesce(status, 'planejada'),
           coalesce(preparacao, '{}'::jsonb), coalesce(registro, '{}'::jsonb),
           coalesce(criado_em, now()), coalesce(atualizado_em, now())
    from jsonb_populate_recordset(null::public.sessoes, p_backup -> 'sessoes');
  end if;

  return jsonb_build_object(
    'rulesets', (select count(*) from public.rulesets),
    'paginas', (select count(*) from public.paginas),
    'fichas', (select count(*) from public.fichas),
    'organizacoes', (select count(*) from public.organizacoes),
    'sessoes', (select count(*) from public.sessoes)
  );
end;
$$;

revoke execute on function public.aplicar_revisao(jsonb, text) from public, anon;
revoke execute on function public.restaurar_backup(jsonb) from public, anon;
grant execute on function public.aplicar_revisao(jsonb, text) to authenticated;
grant execute on function public.restaurar_backup(jsonb) to authenticated;
