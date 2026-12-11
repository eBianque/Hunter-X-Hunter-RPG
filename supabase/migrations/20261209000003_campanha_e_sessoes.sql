-- =============================================================================
-- Campanha e sessões
--   paginas: nova seção "campanha" (texto da campanha; privada até o mestre publicar)
--   sessoes: diário e preparação das sessões. Só o mestre lê e grava.
-- Nada aqui é valor derivado: é tudo texto e listas escritos pelo mestre.
-- =============================================================================

alter table public.paginas drop constraint paginas_seccao_check;
alter table public.paginas
  add constraint paginas_seccao_check check (seccao in ('mundo', 'sistema', 'campanha'));

create table public.sessoes (
  id             uuid primary key default gen_random_uuid(),
  numero         integer not null check (numero >= 0),
  titulo         text not null default '',
  data           date,
  status         text not null default 'planejada' check (status in ('planejada', 'jogada')),
  -- { objetivo, cenas: [{id, texto, feito}], npcs: [ficha_id], ganchos, notas }
  preparacao     jsonb not null default '{}'::jsonb check (jsonb_typeof(preparacao) = 'object'),
  -- { resumo, detalhes, ideias: [{id, texto, usada}] }
  registro       jsonb not null default '{}'::jsonb check (jsonb_typeof(registro) = 'object'),
  criado_em      timestamptz not null default now(),
  atualizado_em  timestamptz not null default now()
);

create index sessoes_numero_idx on public.sessoes (numero);

create trigger sessoes_atualizado_em
  before update on public.sessoes
  for each row execute function public.tocar_atualizado_em();

alter table public.sessoes enable row level security;

create policy "sessoes: mestre faz tudo"
  on public.sessoes for all
  to authenticated
  using ((select public.is_mestre()))
  with check ((select public.is_mestre()));
