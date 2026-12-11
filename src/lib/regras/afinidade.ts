import type { Ruleset } from "./ruleset";

/**
 * Afinidade (%) de um tipo de Nen com uma categoria do hexágono, calculada
 * pela regra do ruleset: distância no hexágono → por_distancia, com exceção
 * das categorias exclusivas (Especialização vale 0 para quem não é Especialista).
 * Devolve null se o tipo ou a categoria não existirem.
 */
export function afinidade(
  r: Pick<Ruleset, "categorias_nen" | "tipos_nen" | "afinidade">,
  tipoId: string,
  categoriaId: string,
): number | null {
  const tipo = r.tipos_nen.find((t) => t.id === tipoId);
  if (!tipo) return null;
  const ordem = r.categorias_nen.map((c) => c.id);
  const i = ordem.indexOf(tipo.categoria_id);
  const j = ordem.indexOf(categoriaId);
  if (i < 0 || j < 0) return null;

  const exclusiva = r.afinidade.exclusivas.find((e) => e.categoria_id === categoriaId);
  if (exclusiva && !exclusiva.tipos_permitidos.includes(tipoId)) {
    return exclusiva.valor_para_outros;
  }

  const n = ordem.length;
  const d = Math.abs(i - j);
  const distancia = Math.min(d, n - d);
  return r.afinidade.por_distancia[Math.min(distancia, r.afinidade.por_distancia.length - 1)];
}

/** Tabela completa tipo × categoria, para a página /sistema e para o Hatsu. */
export function tabelaDeAfinidade(
  r: Pick<Ruleset, "categorias_nen" | "tipos_nen" | "afinidade">,
): Record<string, Record<string, number>> {
  const tabela: Record<string, Record<string, number>> = {};
  for (const t of r.tipos_nen) {
    tabela[t.id] = {};
    for (const c of r.categorias_nen) {
      tabela[t.id][c.id] = afinidade(r, t.id, c.id) ?? 0;
    }
  }
  return tabela;
}
