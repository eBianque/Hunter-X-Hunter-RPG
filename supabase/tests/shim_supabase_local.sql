-- =============================================================================
-- SÓ PARA TESTE LOCAL. NUNCA rode isto no projeto Supabase.
--
-- Imita o mínimo do Supabase que as migrações usam: os papéis anon,
-- authenticated e service_role, a tabela auth.users e a função auth.uid(),
-- além dos grants padrão que o Supabase dá ao schema public.
-- =============================================================================

create role anon nologin;
create role authenticated nologin;
create role service_role nologin bypassrls;

create schema auth;

create table auth.users (
  id                  uuid primary key default gen_random_uuid(),
  email               text unique,
  raw_user_meta_data  jsonb not null default '{}'::jsonb
);

-- Igual ao Supabase: lê o "sub" do JWT guardado em request.jwt.claims.
create function auth.uid()
returns uuid
language sql
stable
as $$
  select nullif(
    (nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'sub'),
    ''
  )::uuid;
$$;

grant usage on schema auth to anon, authenticated, service_role;
grant execute on function auth.uid() to anon, authenticated, service_role;
grant usage on schema public to anon, authenticated, service_role;

alter default privileges in schema public
  grant all on tables to anon, authenticated, service_role;
alter default privileges in schema public
  grant all on functions to anon, authenticated, service_role;
alter default privileges in schema public
  grant all on sequences to anon, authenticated, service_role;
