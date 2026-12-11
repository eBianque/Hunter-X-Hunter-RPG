// O seed que vai para o Supabase tem que fechar com o motor: ruleset válido,
// fichas de exemplo sem referência quebrada (só os órfãos de propósito) e
// sessões/organização apontando para fichas que existem.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import type { FichaRow } from "@/lib/db/tipos";
import { derive } from "./derive";
import { validarRuleset } from "./ruleset";

const pasta = join(process.cwd(), "supabase/seed");
const ler = (n: string) => JSON.parse(readFileSync(join(pasta, n), "utf8"));

const dados = { ...ler("ruleset-v1.json"), gerador: ler("gerador-provisorio.json") };
const exemplos = ler("exemplos.json") as {
  fichas: FichaRow[];
  organizacoes: { membros: { ficha_id: string }[] }[];
  sessoes: { preparacao: { npcs: string[] } }[];
};

describe("seed do Supabase", () => {
  const v = validarRuleset(dados);

  it("o ruleset com o gerador provisório é válido", () => {
    expect(v.ok ? [] : v.erros).toEqual([]);
  });

  it("as fichas de exemplo só têm os órfãos de propósito", () => {
    if (!v.ok) throw new Error("ruleset inválido");
    const orfaos = exemplos.fichas.flatMap((f) => {
      const d = derive(f, v.ruleset);
      return [
        ...d.orfaos.pericias.map((o) => `${f.nome}: perícia ${o.id}`),
        ...d.orfaos.pericias_nen.map((o) => `${f.nome}: técnica ${o.id}`),
        ...d.orfaos.habilidades.map((id) => `${f.nome}: habilidade ${id}`),
        ...(d.orfaos.origem_id ? [`${f.nome}: origem`] : []),
        ...(d.orfaos.tipo_nen_id ? [`${f.nome}: tipo de Nen`] : []),
      ];
    });
    expect(orfaos).toEqual(["Mirela Tosh: perícia jogos_e_apostas"]);
  });

  it("os níveis de ameaça das fichas existem no gerador", () => {
    const niveis = new Set(dados.gerador.niveis.map((n: { id: string }) => n.id));
    for (const f of exemplos.fichas) if (f.nivel_ameaca) expect(niveis.has(f.nivel_ameaca)).toBe(true);
  });

  it("organização e sessões apontam para fichas que existem", () => {
    const ids = new Set(exemplos.fichas.map((f) => f.id));
    const citadas = [
      ...exemplos.organizacoes.flatMap((o) => o.membros.map((m) => m.ficha_id)),
      ...exemplos.sessoes.flatMap((s) => s.preparacao.npcs),
    ];
    expect(citadas.filter((id) => !ids.has(id))).toEqual([]);
  });
});
