# HxH RPG — NPCs, mundo e sistema

App do mestre para o RPG de Hunter x Hunter. Next.js 16 + Supabase.
As regras de arquitetura estão em [`CLAUDE.md`](./CLAUDE.md).

## Colocar no ar pela primeira vez

### 1. Criar o projeto no Supabase

Crie um projeto novo no plano gratuito em supabase.com. Anote a **URL do
projeto** e a **chave publicável** (em Project Settings → API Keys).

### 2. Aplicar as migrações

Opção A, pelo painel: abra o **SQL Editor** e rode, nesta ordem, o conteúdo de
cada arquivo de `supabase/migrations/` (do mais antigo para o mais novo):

1. `20261209000001_schema.sql`
2. `20261209000002_rls.sql`
3. `20261209000003_campanha_e_sessoes.sql`
4. `20261210000004_revogar_execucao.sql`
5. `20261210000005_revisao_e_backup.sql`

Opção B, pela linha de comando:

```bash
npx supabase login
npx supabase link --project-ref SEU-PROJECT-REF
npx supabase db push
```

> Não rode nada de `supabase/tests/` no projeto: aquilo é só para teste local.

O verificador de segurança do Supabase vai continuar apontando `is_mestre()`
como executável por anônimo e por usuário logado. É de propósito: as regras de
acesso chamam essa função com o papel de quem consulta, e ela só responde se
quem pergunta é mestre.

### 2b. Carregar os dados iniciais

`supabase/seed/seed.sql` traz o ruleset (versão 1, ativa), as 13 páginas
(sistema, mundo e o espaço da campanha, que nasce só do mestre) e os exemplos
(6 NPCs, uma organização e duas sessões, todos marcados como exemplo). Rode o
arquivo no **SQL Editor**. Ele não duplica nada se rodar de novo.

Se mudar algum JSON de `supabase/seed/`, gere o SQL de novo com
`node supabase/seed/gerar-seed.mjs`.

### 3. Criar a conta do mestre

1. Em **Authentication → Users**, adicione um usuário com seu e-mail e uma
   senha, marcando para confirmar o e-mail automaticamente.
2. No **SQL Editor**, promova essa conta a mestre:

```sql
update public.profiles
   set papel = 'mestre', nome = 'Eduardo'
 where id = (select id from auth.users where email = 'SEU@EMAIL');
```

3. Em **Authentication**, desligue o cadastro de novos usuários (a opção de
   permitir sign-ups). Assim ninguém cria conta sozinho; contas de jogador, no
   futuro, você cria à mão.

### 4. Publicar na Vercel

1. Suba este código para um repositório no GitHub (pode ser privado).
2. Em vercel.com, entre com a conta do GitHub, clique em **Add New → Project**
   e importe o repositório. A Vercel reconhece que é Next.js sozinha.
3. Em **Environment Variables**, coloque:
   - `NEXT_PUBLIC_SUPABASE_URL` = a URL do projeto Supabase
   - `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` = a chave publicável
4. Clique em **Deploy**. O site sai num endereço `*.vercel.app`.
5. No Supabase, em **Authentication → URL Configuration**, coloque esse
   endereço como **Site URL**.

Daí em diante, cada mudança enviada ao GitHub vira uma nova versão no ar.

### 4 (alternativa). Publicar no Netlify

O Netlify também reconhece Next.js sozinho; o `netlify.toml` só fixa o comando
de build e o Node 22. O endereço e a chave publicável do Supabase já estão
embutidos em `src/lib/supabase/env.ts` como padrão, então o site funciona mesmo
sem variáveis de ambiente (se você definir as variáveis, elas têm prioridade).

**Sem GitHub (Netlify Drop):** entre em app.netlify.com, abra
app.netlify.com/drop e arraste a pasta do projeto (sem `node_modules` e sem
`.next`). O Netlify instala, compila e publica num endereço `*.netlify.app`.
Para atualizar, abra o projeto no Netlify, vá em **Deploys** e arraste a pasta
de novo.

**Com GitHub:** **Add new project → Import an existing project**, escolha o
repositório e clique em **Deploy**. Cada mudança enviada ao GitHub vira uma
nova versão.

**Pela linha de comando:** `npx netlify-cli login`, depois
`npx netlify-cli deploy --build --prod` (com Next.js o `--build` é obrigatório).

Depois do primeiro deploy, no Supabase, em **Authentication → URL
Configuration**, coloque o endereço `*.netlify.app` como **Site URL**.

### 5. Rodar localmente

```bash
cp .env.example .env.local   # e preencha URL e chave publicável
npm install
npm run dev
```

Abra http://localhost:3000, clique em **Mestre** e entre com a conta do passo 3.

## Testes

```bash
npm test          # motor de regras (fórmulas, derive, contador de criação)
npm run test:db   # aplica as migrações num Postgres descartável e testa a RLS
TESTES=supabase/tests/seed.test.sql npm run test:db   # testa o seed (2 vezes seguidas)
```

O `test:db` precisa dos binários do Postgres instalados (`initdb`, `pg_ctl`,
`psql`). Ele nunca toca no seu projeto Supabase.

## Backup

O plano gratuito do Supabase não guarda backup. A tela `/backup` (fase 9)
exporta e importa tudo em JSON. Até lá, não coloque nada insubstituível.
