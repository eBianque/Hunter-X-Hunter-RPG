// Gera supabase/seed/seed.sql a partir dos JSON desta pasta:
//   ruleset-v1.json + gerador-provisorio.json  -> rulesets (versão 1, ativa)
//   paginas-sistema.json + paginas-mundo-e-campanha.json -> paginas
//   exemplos.json -> fichas, organizacoes, sessoes
// Rodar: node supabase/seed/gerar-seed.mjs
// O SQL é idempotente (on conflict do nothing): rodar de novo não duplica nada
// nem passa por cima do que o mestre já editou.
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const aqui = dirname(fileURLToPath(import.meta.url));
const ler = (n) => JSON.parse(readFileSync(join(aqui, n), "utf8"));

export const RULESET_ID = "a0000000-0000-4000-8000-000000000001";

// Dollar-quoting: o conteúdo vai literal, sem escapar aspas.
function literal(texto, marca = "t") {
  const tag = `$${marca}$`;
  if (texto.includes(tag)) throw new Error(`o texto contém ${tag}`);
  return `${tag}${texto}${tag}`;
}
const jsonb = (v) => `${literal(JSON.stringify(v), "j")}::jsonb`;
const texto = (v) => (v === null || v === undefined ? "null" : literal(String(v)));
const bool = (v) => (v ? "true" : "false");
const arrTexto = (lista) => (lista.length ? `array[${lista.map(texto).join(", ")}]::text[]` : "'{}'::text[]");

export function gerarSeed() {
  const dados = { ...ler("ruleset-v1.json"), gerador: ler("gerador-provisorio.json") };
  const paginas = [
    ...ler("paginas-sistema.json"),
    ...ler("paginas-mundo-e-campanha.json"),
  ];
  const ex = ler("exemplos.json");
  const linhas = [
    "-- Gerado por supabase/seed/gerar-seed.mjs. Não edite à mão.",
    "begin;",
    "",
    "insert into public.rulesets (id, versao, dados, nota, ativo) values (",
    `  '${RULESET_ID}', 1, ${jsonb(dados)},`,
    `  ${texto("Versão inicial, extraída do documento de regras. Tabela do gerador provisória.")}, true`,
    ") on conflict do nothing;",
    "",
  ];
  for (const p of paginas) {
    linhas.push(
      "insert into public.paginas (slug, titulo, corpo, seccao, ordem, publico) values (" +
        [texto(p.slug), texto(p.titulo), texto(p.corpo), texto(p.seccao), p.ordem, bool(p.publico)].join(", ") +
        ") on conflict (slug) do nothing;",
    );
  }
  linhas.push("");
  for (const f of ex.fichas) {
    linhas.push(
      "insert into public.fichas (id, tipo, nome, dono_id, ruleset_id, origem_id, tipo_nen_id, nao_desperto, pericias, pericias_nen, habilidades, hatsu, extra, nivel_ameaca, tags, notas, publico) values (" +
        [
          `'${f.id}'`, texto(f.tipo), texto(f.nome), "null", `'${RULESET_ID}'`, texto(f.origem_id), texto(f.tipo_nen_id),
          bool(f.nao_desperto), jsonb(f.pericias), jsonb(f.pericias_nen), jsonb(f.habilidades), jsonb(f.hatsu),
          jsonb(f.extra), texto(f.nivel_ameaca), arrTexto(f.tags), texto(f.notas), bool(f.publico),
        ].join(", ") +
        ") on conflict (id) do nothing;",
    );
  }
  linhas.push("");
  for (const o of ex.organizacoes) {
    linhas.push(
      "insert into public.organizacoes (id, nome, resumo, objetivos, segredos, membros, publico) values (" +
        [`'${o.id}'`, texto(o.nome), texto(o.resumo), texto(o.objetivos), texto(o.segredos), jsonb(o.membros), bool(o.publico)].join(", ") +
        ") on conflict (id) do nothing;",
    );
  }
  linhas.push("");
  for (const s of ex.sessoes) {
    linhas.push(
      "insert into public.sessoes (id, numero, titulo, data, status, preparacao, registro) values (" +
        [`'${s.id}'`, s.numero, texto(s.titulo), s.data ? `'${s.data}'` : "null", texto(s.status), jsonb(s.preparacao), jsonb(s.registro)].join(", ") +
        ") on conflict (id) do nothing;",
    );
  }
  linhas.push("", "commit;", "");
  return linhas.join("\n");
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  writeFileSync(join(aqui, "seed.sql"), gerarSeed());
  console.log("supabase/seed/seed.sql gerado");
}
