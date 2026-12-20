/**
 * Hatsu da ficha: só o que o mestre escreve (escolhas). Não há mão nem grau, e
 * o custo em PA é o número que o mestre define (sem sugestão automática).
 */
import { afinidade } from "./afinidade";
import type { Ruleset } from "./ruleset";

/** Uma habilidade de Hatsu como fica guardada em fichas.hatsu. */
export type HatsuFicha = {
  id: string;
  nome: string;
  /** id da perícia testada ("" = nenhuma). */
  teste: string;
  /** ids das características (Reforçar, Lançar...). */
  caracteristicas: string[];
  /** Efeitos de combate, em texto livre. */
  efeitos_combate: string;
  /** Custo em PA definido pelo mestre; null = ainda não definido. */
  custo_pa: number | null;
  efeito: string;
  fora_de_combate: string;
  /** Condições e juramentos, em texto livre. */
  condicoes_texto: string;
};

export function hatsuVazio(id: string): HatsuFicha {
  return {
    id,
    nome: "",
    teste: "",
    caracteristicas: [],
    efeitos_combate: "",
    custo_pa: null,
    efeito: "",
    fora_de_combate: "",
    condicoes_texto: "",
  };
}

/**
 * Lê um item qualquer de fichas.hatsu com tolerância (dados antigos ou
 * incompletos). Campos que saíram da ficha (mão, grau, condição) são ignorados.
 */
export function lerHatsu(item: unknown, indice: number): HatsuFicha {
  const o = (item && typeof item === "object" ? item : {}) as Record<string, unknown>;
  const s = (v: unknown) => (typeof v === "string" ? v : "");
  return {
    id: s(o.id) || `hatsu-${indice + 1}`,
    nome: s(o.nome),
    teste: s(o.teste),
    caracteristicas: Array.isArray(o.caracteristicas) ? o.caracteristicas.filter((x): x is string => typeof x === "string") : [],
    efeitos_combate: s(o.efeitos_combate),
    custo_pa: typeof o.custo_pa === "number" ? o.custo_pa : null,
    efeito: s(o.efeito),
    fora_de_combate: s(o.fora_de_combate),
    condicoes_texto: s(o.condicoes_texto),
  };
}

/**
 * Alguma característica escolhida é proibida para o tipo de Nen: a afinidade
 * dela cai numa linha da tabela do ruleset que não é permitida (ex.:
 * Especialização para quem não é Especialista).
 */
export function caracteristicaProibida(h: HatsuFicha, tipoNenId: string | null, r: Ruleset): boolean {
  if (!tipoNenId) return false;
  return h.caracteristicas.some((id) => {
    const car = r.hatsu.caracteristicas.find((c) => c.id === id);
    if (!car) return false;
    const af = afinidade(r, tipoNenId, car.categoria_id);
    const linha = af === null ? null : r.hatsu.afinidade_custo.find((l) => l.afinidade === af);
    return !!linha && !linha.permitido;
  });
}
