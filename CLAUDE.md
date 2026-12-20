# CLAUDE.md — leia antes de mexer em qualquer coisa

App do mestre para o RPG de Hunter x Hunter: fichas de NPC/fera, gerador,
editor do sistema e as páginas públicas do mundo e das regras.
Leia também `AGENTS.md` (regras do Next.js 16 instalado).

## A invariante que não se quebra

Existem duas categorias de dado, e elas nunca se misturam:

1. **Ruleset**: a definição do sistema (perícias com base e grupo, perícias de
   Nen, origens e bônus, tipos de Nen e afinidades, estados, catálogo de
   habilidades gerais, fórmulas dos derivados, parâmetros de criação, pesos do
   gerador). É **um documento JSONB único por revisão** na tabela `rulesets`.
   Exatamente uma revisão fica `ativo = true`.
2. **Ficha**: só as **escolhas** do personagem (origem, tipo de Nen, pontos
   comprados por perícia, habilidades escolhidas por id, Hatsu, notas, tags).

**Nenhum valor derivado é persistido. Em nenhuma tabela, em nenhum cache, em
nenhum JSON de exportação, em nenhum estado de formulário enviado ao banco.**
Vida, PE, Aura/PA, Fluxo, RD do Ten, bônus de dano, total de cada perícia,
Difícil e Extremo são calculados em tempo de leitura pela função pura
`derive(ficha, ruleset)`. Mudar uma fórmula ou a base de uma perícia muda todas
as fichas na próxima renderização, sem migração e sem script.

O banco reforça isso: `fichas.pericias` e `fichas.pericias_nen` só aceitam
`{ "id": inteiro >= 0 }` (CHECK `eh_mapa_de_pontos`). Se você sentir vontade de
afrouxar esse CHECK para guardar um total, pare: o desenho está errado.

Consequências obrigatórias:

- Perícias, origens, estados, tipos de Nen e habilidades são referenciados por
  **id estável (slug)**, nunca por nome. Renomear "Luta" não pode quebrar ficha.
- **Nenhum componente tem lista de perícias (ou origens, estados...) escrita no
  código.** Tudo vem do ruleset ativo.
- A ficha **sempre** é calculada com o ruleset **ativo**. `fichas.ruleset_id`
  só registra contra qual revisão ela foi validada por último.
- Pontos de uma perícia removida do ruleset **não são apagados**: ficam no mapa
  sob o id antigo e aparecem como órfãos em `/auditoria`. Órfão é calculado na
  leitura (id que não existe no ruleset ativo), não é uma flag gravada.

## Fórmulas

As fórmulas vivem no ruleset como texto editável pelo mestre. São avaliadas
por um avaliador próprio (tokenizador + descida recursiva).
**Proibido `eval`, `new Function`, `Function(...)`, `vm` ou qualquer coisa que
execute string como código.** Gramática: números, `+ - * / ( )`, variáveis
(ids de perícia e constantes do ruleset) e `MIN`, `MAX`, `PISO`, `TETO`, `ARRED`.

## Onde fica o motor (`src/lib/regras/`)

- `ruleset.ts`: formato do ruleset em Zod (objetos estritos) + validação
  cruzada (ids únicos, referências existentes, fórmulas que compilam).
  `validarRuleset()` devolve erros legíveis; use antes de salvar uma revisão.
- `formula.ts`: o avaliador. `validarFormula()` bloqueia sintaxe errada,
  variável inexistente e divisão por constante zero.
- `derive.ts`: `derive(ficha, ruleset)`. Pura, determinística, não altera as
  entradas. Devolve perícias (todas as ativas, inclusive zeradas), técnicas,
  atributos, habilidades com requisitos conferidos e órfãos.
- `criacao.ts`: `verificarCriacao()`. É o **contador de criação**: conta pontos
  de perícia e de Nen gastos, técnicas avançadas, Hatsu e habilidades gerais, e
  junta os avisos das regras (máximo por perícia/técnica, requisito de
  habilidade, Nen em não desperto, órfãos) para a auditoria. Não há orçamento.
- `afinidade.ts`: afinidade pelo hexágono (regra do ruleset, não tabela fixa).
- `supabase/seed/ruleset-v1.json`: ruleset inicial, extraído do documento de
  regras do mestre. É dado de seed e fixture de teste, não lista em componente.

Convenções do motor:

- Variáveis das fórmulas: id de cada perícia **ativa** (vale o total), id de
  cada técnica de Nen (vale o valor; 0 se bloqueada ou não desperto), as
  `constantes` do ruleset e `desperto` (1 ou 0). Nas fórmulas de Difícil e
  Extremo, `pericia` é o total da perícia. Nomes ignoram maiúsculas e acentos.
- Separador de argumentos: `;` ou `,`. Decimal com ponto.
- Arredondamento final por fórmula (`baixo`, `cima`, `proximo`, `nenhum`), com
  correção de ruído de ponto flutuante antes de arredondar.
- Técnica de Nen avançada está **liberada quando o id dela está em
  `fichas.pericias_nen`**, mesmo com 0 pontos (`{"gyo": 0}` = Gyo liberado, valor 5).
- O bônus de "Idiomas" das origens vai para `idiomas_outras` (como na planilha).
- Pontos órfãos continuam no contador de pontos gastos até serem resolvidos em `/auditoria`.

## Regras do domínio que não são óbvias

- **Não existe orçamento de criação** (decisão do mestre). A ficha mostra só o
  contador de pontos gastos; nenhum total limita o gasto e nada bloqueia salvar,
  para nenhum tipo de ficha. Os números de `criacao` do ruleset continuam lá
  como regra escrita (aparecem na página Sistema), e o máximo por perícia e por
  técnica continua marcado na ficha e na auditoria, sem bloquear.
- **Não crie ficha de jogador.** A política de RLS de jogador existe e está
  ativa, mas é inócua enquanto não houver ficha com `tipo = 'jogador'`.
- **Hatsu na ficha** (`src/lib/regras/hatsu.ts`): habilidade, teste, características,
  efeitos de combate, custo PA, efeito, fora de combate e condições/juramento. Não
  tem mão nem grau (decisão do mestre), e o custo PA é o número que o mestre
  escreve, sem sugestão automática. Itens antigos com `mao`, `grau` ou `condicao`
  são lidos ignorando esses campos.
- Fera é `fichas.tipo = 'fera'`: mesmo ruleset, mesmo motor. O que é só dela
  (tamanho, habitat, comportamento) vai em `fichas.extra`.
- Não invente regra, perícia, fórmula ou valor. A fonte é o documento de regras
  do mestre. Se algo estiver ambíguo, pergunte.
- **O texto das regras é do autor.** Ao semear ou exibir páginas, copie o texto
  como está, sem corrigir ortografia nem reescrever. Só a formatação (markdown)
  pode ser normalizada.

## Segurança: três barreiras

1. `src/proxy.ts` (no Next 16, o antigo middleware se chama proxy) barra as
   rotas de `ROTAS_DE_MESTRE` (`src/lib/rotas.ts`) sem sessão de mestre.
2. O layout `src/app/(mestre)/layout.tsx` chama `exigirMestre()` de novo.
   **Toda Server Action que escreve chama `exigirMestre()` antes de tudo.**
3. A RLS do Postgres (`supabase/migrations/*_rls.sql`) é a barreira final.
   As telas gravam direto do navegador com a sessão do mestre, então é a RLS
   que decide. O app só usa a chave publicável; **nunca** coloque a service
   role no app.

Operações que precisam ser inteiras rodam no banco, numa transação:
`aplicar_revisao(dados, nota)` (nova versão ativa + desativa a anterior) e
`restaurar_backup(backup)`. As duas são SECURITY INVOKER e conferem mestre.

Rota nova de mestre: adicione em `ROTAS_DE_MESTRE` e coloque a página dentro
de `src/app/(mestre)/`.

O que é só do mestre:
- `fichas`, `organizacoes` e `sessoes` (diário e preparação de sessão): RLS só mestre.
- `paginas` com `publico = false` (a seção `campanha` nasce assim): anônimo e
  jogador não leem. Publicar é virar `publico = true`.
- `/modelo` é público e não grava nada: é a folha de jogador calculada ao vivo.

## Onde ficam as telas (`src/site/`)

- As telas vieram do protótipo e estão em JSX (`src/site/paginas/*.jsx`). As
  páginas de `src/app` são finas: leem os parâmetros e renderizam a tela.
- `src/site/Casca.jsx` é a moldura (topo, menu do mestre). O layout raiz lê no
  servidor a sessão, o ruleset ativo e as páginas visíveis e passa para ela.
- `src/site/loja.js` é a camada de dados no navegador: listas na memória,
  `gravar`/`apagar` otimistas com fila por item. **Só existe no navegador**: a
  Casca só monta as telas depois de montar no cliente, para que esse estado de
  módulo nunca rode no servidor (lá ele vazaria entre pessoas).
- Navegação pelas telas usa nomes curtos (`npc-<id>`, `sessao-<id>`,
  `mesa-a--b`); `caminho()` em `src/site/ui.jsx` traduz para as URLs reais.
- Nada de valor derivado sai da loja para o banco: `paraTabela()` só manda as
  colunas de escolha de cada tabela.

## Stack e convenções

- Next.js 16 (App Router) + TypeScript + Tailwind v4. Sem ORM. Server
  Components para ler sessão e dados iniciais; as telas são Client Components.
- `cacheComponents` está **desligado** em `next.config.ts` (modelo clássico de
  renderização dinâmica). Não religue sem revisar todas as leituras de sessão.
- Supabase via `@supabase/ssr`: `criarClienteServidor()` no servidor,
  `criarClienteNavegador()` no cliente. Use `auth.getClaims()`, não `getSession()`
  no servidor.
- Tipos do banco escritos à mão em `src/lib/db/tipos.ts`. Mudou migração, mude lá.
- Zod valida o formato do ruleset. Vitest testa o motor de regras.
- Nomes do domínio em português (ficha, pericia, origem). `derive` mantém o
  nome usado na especificação.
- Tema escuro único; tokens de cor em `src/app/globals.css` (`aura`, `pendente`,
  `salvo`, `erro`...). Salvamento sempre mostra pendente / salvo / erro.

## Comandos

```bash
npm run dev        # desenvolvimento
npm test           # testes do motor (Vitest)
npm run test:db    # migrações + RLS num Postgres descartável (precisa dos binários do Postgres)
npm run build      # build de produção
```

Teste de ponta a ponta das telas contra um Supabase local imitado (Postgres
real + RLS real): veja `e2e/LEIA-ME.md`.
