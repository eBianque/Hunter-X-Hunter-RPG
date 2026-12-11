-- =============================================================================
-- Row Level Security
--
-- Regras:
--   paginas, rulesets  -> leitura para anônimo (só o que é público/ativo);
--                         escrita só mestre
--   fichas, organizacoes -> tudo só mestre
--   fichas (jogador)   -> select/update da própria ficha de jogador.
--                         Ativa hoje, mas inócua: não existe ficha de jogador.
--   profiles           -> cada um lê o próprio; mestre lê e altera todos.
--                         Ninguém altera o próprio papel (sem escalada).
-- =============================================================================

-- -----------------------------------------------------------------------------
-- is_mestre(): SECURITY DEFINER para não cair em recursão de RLS em profiles.
-- -----------------------------------------------------------------------------
create or replace function public.is_mestre()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.profiles p
    where p.id = (select auth.uid())
      and p.papel = 'mestre'
  );
$$;

revoke all on function public.is_mestre() from public;
grant execute on function public.is_mestre() to anon, authenticated;

alter table public.profiles     enable row level security;
alter table public.rulesets     enable row level security;
alter table public.fichas       enable row level security;
alter table public.organizacoes enable row level security;
alter table public.paginas      enable row level security;

-- -----------------------------------------------------------------------------
-- profiles
-- -----------------------------------------------------------------------------
create policy "profiles: cada um lê o próprio"
  on public.profiles for select
  to authenticated
  using (id = (select auth.uid()));

create policy "profiles: mestre lê todos"
  on public.profiles for select
  to authenticated
  using ((select public.is_mestre()));

create policy "profiles: só mestre altera"
  on public.profiles for update
  to authenticated
  using ((select public.is_mestre()))
  with check ((select public.is_mestre()));

-- Sem política de insert (o trigger security definer cria o perfil) e sem
-- delete (o perfil some em cascata com o usuário do Auth).

-- -----------------------------------------------------------------------------
-- rulesets
-- Anônimo lê só a revisão ativa (é tudo que /sistema precisa); o histórico de
-- revisões, com as notas do mestre, fica só para o mestre.
-- -----------------------------------------------------------------------------
create policy "rulesets: todos leem o ativo; mestre lê todos"
  on public.rulesets for select
  to anon, authenticated
  using (ativo or (select public.is_mestre()));

create policy "rulesets: só mestre insere"
  on public.rulesets for insert
  to authenticated
  with check ((select public.is_mestre()));

create policy "rulesets: só mestre altera"
  on public.rulesets for update
  to authenticated
  using ((select public.is_mestre()))
  with check ((select public.is_mestre()));

create policy "rulesets: só mestre apaga"
  on public.rulesets for delete
  to authenticated
  using ((select public.is_mestre()));

-- -----------------------------------------------------------------------------
-- paginas
-- -----------------------------------------------------------------------------
create policy "paginas: todos leem as públicas; mestre lê todas"
  on public.paginas for select
  to anon, authenticated
  using (publico or (select public.is_mestre()));

create policy "paginas: só mestre insere"
  on public.paginas for insert
  to authenticated
  with check ((select public.is_mestre()));

create policy "paginas: só mestre altera"
  on public.paginas for update
  to authenticated
  using ((select public.is_mestre()))
  with check ((select public.is_mestre()));

create policy "paginas: só mestre apaga"
  on public.paginas for delete
  to authenticated
  using ((select public.is_mestre()));

-- -----------------------------------------------------------------------------
-- fichas
-- -----------------------------------------------------------------------------
create policy "fichas: mestre faz tudo"
  on public.fichas for all
  to authenticated
  using ((select public.is_mestre()))
  with check ((select public.is_mestre()));

-- Terreno pronto para fichas de jogador. Hoje não libera nada, porque não
-- existe nenhuma ficha com tipo = 'jogador'.
-- ATENÇÃO para o futuro: com esta política o jogador pode alterar QUALQUER
-- coluna da própria ficha (inclusive notas e nivel_ameaca). Antes de abrir a
-- rota de jogador, restrinja colunas (grant por coluna ou RPC) e tire as notas
-- do mestre desta tabela.
create policy "fichas: jogador lê a própria ficha de jogador"
  on public.fichas for select
  to authenticated
  using (dono_id = (select auth.uid()) and tipo = 'jogador');

create policy "fichas: jogador altera a própria ficha de jogador"
  on public.fichas for update
  to authenticated
  using (dono_id = (select auth.uid()) and tipo = 'jogador')
  with check (dono_id = (select auth.uid()) and tipo = 'jogador');

-- -----------------------------------------------------------------------------
-- organizacoes
-- -----------------------------------------------------------------------------
create policy "organizacoes: mestre faz tudo"
  on public.organizacoes for all
  to authenticated
  using ((select public.is_mestre()))
  with check ((select public.is_mestre()));
