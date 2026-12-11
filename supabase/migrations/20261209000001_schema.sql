-- =============================================================================
-- Esquema base: perfis, ruleset versionado, fichas, organizações e páginas.
--
-- INVARIANTE (ver CLAUDE.md): nenhuma coluna guarda valor derivado.
-- Vida, PE, Aura, Fluxo, RD do Ten, bônus de dano, total de perícia, Difícil e
-- Extremo são SEMPRE calculados em tempo de leitura por derive(ficha, ruleset).
-- Os mapas de pontos da ficha só aceitam números (pontos comprados), e isso é
-- garantido por CHECK abaixo.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- Funções auxiliares de validação (usadas em CHECK)
-- -----------------------------------------------------------------------------

-- Objeto JSON cujos valores são todos números inteiros >= 0.
-- Ex.: {"forca": 20, "luta": 35}. Chave = id estável (slug) da perícia.
create or replace function public.eh_mapa_de_pontos(j jsonb)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select jsonb_typeof(j) = 'object'
     and not exists (
       select 1
       from jsonb_each(j) as e(chave, valor)
       where jsonb_typeof(e.valor) <> 'number'
          or (e.valor)::numeric < 0
          or (e.valor)::numeric <> trunc((e.valor)::numeric)
     );
$$;

-- Array JSON cujos itens são todos strings (ids estáveis).
create or replace function public.eh_lista_de_ids(j jsonb)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select jsonb_typeof(j) = 'array'
     and not exists (
       select 1 from jsonb_array_elements(j) as e(item)
       where jsonb_typeof(e.item) <> 'string'
     );
$$;

-- Mantém atualizado_em em dia.
create or replace function public.tocar_atualizado_em()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.atualizado_em := now();
  return new;
end;
$$;

-- -----------------------------------------------------------------------------
-- profiles
-- -----------------------------------------------------------------------------
create table public.profiles (
  id         uuid primary key references auth.users (id) on delete cascade,
  nome       text not null default '',
  papel      text not null default 'jogador'
             check (papel in ('mestre', 'jogador')),
  criado_em  timestamptz not null default now()
);

comment on table public.profiles is
  'Um perfil por usuário do Auth. Papel ''mestre'' é dado manualmente (ver README).';

-- Todo usuário novo do Auth ganha um perfil de jogador. Mestre é promovido à mão.
create or replace function public.criar_profile_para_novo_usuario()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, nome)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'nome', ''));
  return new;
end;
$$;

create trigger ao_criar_usuario
  after insert on auth.users
  for each row execute function public.criar_profile_para_novo_usuario();

-- -----------------------------------------------------------------------------
-- rulesets: a definição do sistema, um documento JSONB por revisão
-- -----------------------------------------------------------------------------
create table public.rulesets (
  id         uuid primary key default gen_random_uuid(),
  versao     integer not null unique check (versao > 0),
  dados      jsonb not null check (jsonb_typeof(dados) = 'object'),
  nota       text not null default '',
  criado_em  timestamptz not null default now(),
  ativo      boolean not null default false
);

comment on table public.rulesets is
  'Cada linha é uma revisão imutável do sistema. Exatamente uma fica ativa; as fichas sempre usam a ativa.';

-- No máximo um ruleset ativo por vez.
create unique index rulesets_um_so_ativo on public.rulesets (ativo) where ativo;

-- -----------------------------------------------------------------------------
-- fichas: SOMENTE as escolhas do personagem
-- -----------------------------------------------------------------------------
create table public.fichas (
  id             uuid primary key default gen_random_uuid(),
  tipo           text not null check (tipo in ('npc', 'fera', 'jogador')),
  nome           text not null check (length(trim(nome)) > 0),
  dono_id        uuid references auth.users (id) on delete set null,
  -- Só registra contra qual revisão a ficha foi validada por último.
  -- A ficha SEMPRE é calculada com o ruleset ativo.
  ruleset_id     uuid references public.rulesets (id) on delete set null,
  origem_id      text,
  tipo_nen_id    text,
  nao_desperto   boolean not null default false,
  -- id da perícia -> pontos comprados (nunca o total)
  pericias       jsonb not null default '{}'::jsonb
                 check (public.eh_mapa_de_pontos(pericias)),
  -- id da técnica de Nen -> pontos comprados (nunca o valor final)
  pericias_nen   jsonb not null default '{}'::jsonb
                 check (public.eh_mapa_de_pontos(pericias_nen)),
  -- ids das habilidades gerais escolhidas
  habilidades    jsonb not null default '[]'::jsonb
                 check (public.eh_lista_de_ids(habilidades)),
  -- habilidades de Hatsu, escritas pelo mestre
  hatsu          jsonb not null default '[]'::jsonb
                 check (jsonb_typeof(hatsu) = 'array'),
  -- dados livres (idade, gênero, licença; para fera: tamanho, habitat...)
  extra          jsonb not null default '{}'::jsonb
                 check (jsonb_typeof(extra) = 'object'),
  nivel_ameaca   text,
  tags           text[] not null default '{}',
  notas          text not null default '',
  publico        boolean not null default false,
  criado_em      timestamptz not null default now(),
  atualizado_em  timestamptz not null default now()
);

create index fichas_tipo_idx on public.fichas (tipo);
create index fichas_dono_idx on public.fichas (dono_id) where dono_id is not null;
create index fichas_tags_idx on public.fichas using gin (tags);

create trigger fichas_atualizado_em
  before update on public.fichas
  for each row execute function public.tocar_atualizado_em();

-- -----------------------------------------------------------------------------
-- organizacoes
-- -----------------------------------------------------------------------------
create table public.organizacoes (
  id             uuid primary key default gen_random_uuid(),
  nome           text not null check (length(trim(nome)) > 0),
  resumo         text not null default '',
  objetivos      text not null default '',
  segredos       text not null default '',
  -- [{ "ficha_id": "<uuid>", "funcao": "..." }]
  membros        jsonb not null default '[]'::jsonb
                 check (jsonb_typeof(membros) = 'array'),
  publico        boolean not null default false,
  criado_em      timestamptz not null default now(),
  atualizado_em  timestamptz not null default now()
);

create trigger organizacoes_atualizado_em
  before update on public.organizacoes
  for each row execute function public.tocar_atualizado_em();

-- -----------------------------------------------------------------------------
-- paginas: texto corrido do mundo e do sistema (markdown)
-- -----------------------------------------------------------------------------
create table public.paginas (
  id             uuid primary key default gen_random_uuid(),
  slug           text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  titulo         text not null,
  corpo          text not null default '',
  seccao         text not null check (seccao in ('mundo', 'sistema')),
  ordem          integer not null default 0,
  -- false = conteúdo só do mestre (aparece para ele, nunca para anônimo)
  publico        boolean not null default true,
  criado_em      timestamptz not null default now(),
  atualizado_em  timestamptz not null default now()
);

create index paginas_seccao_ordem_idx on public.paginas (seccao, ordem);

create trigger paginas_atualizado_em
  before update on public.paginas
  for each row execute function public.tocar_atualizado_em();
