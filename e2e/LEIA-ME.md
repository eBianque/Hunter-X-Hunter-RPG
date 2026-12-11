# Teste de ponta a ponta (local)

Roda o site de verdade contra um "Supabase falso": um Postgres local com o
shim de `supabase/tests`, as migrações e o seed, atrás de uma imitação mínima do
PostgREST e do login (`supabase-falso.mjs`). As consultas rodam com
`SET ROLE anon/authenticated` e o JWT em `request.jwt.claims`, então a RLS
testada é a de verdade. Nada disso toca no projeto Supabase.

Precisa: binários do Postgres, Node, Python com Playwright e Chrome.

```bash
# 1. banco (como o usuário postgres)
su postgres -c "bash e2e/iniciar-banco.sh"
# 2. Supabase falso (precisa do pacote pg: npm i --no-save pg)
node e2e/supabase-falso.mjs &
# 3. chave anônima de teste (JWT HS256 com o segredo do servidor falso)
export NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:54321
export NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=$(node e2e/chave-anonima.mjs)
npx next build && npx next start -p 3000 &
# 4. o teste
python3 e2e/testar_site.py
```

Usuários de teste: `mestre@teste` e `jogador@teste`, senha `senha-de-teste`.
