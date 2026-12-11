/**
 * Hatsu da ficha: o que o mestre escreve (escolhas) e o custo sugerido pela
 * tabela do documento (derivado, nunca gravado). O custo final é decisão do
 * mestre ("é a base caso precise, mas é maleável"): fica em custo_pa quando ele
 * define; null quer dizer "use o sugerido".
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
  /** id da abordagem do Janken ("" = nenhuma). */
  mao: string;
  /** id do grau de efeito ("" = não definido). */
  grau: string;
  /** id da condição que reduz o custo ("" = nenhuma). */
  condicao: string;
  /** Custo final definido pelo mestre; null = usar o sugerido. */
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
    mao: "",
    grau: "",
    condicao: "",
    custo_pa: null,
    efeito: "",
    fora_de_combate: "",
    condicoes_texto: "",
  };
}

/** Lê um item qualquer de fichas.hatsu com tolerância (dados antigos ou incompletos). */
export function lerHatsu(item: unknown, indice: number): HatsuFicha {
  const o = (item && typeof item === "object" ? item : {}) as Record<string, unknown>;
  const s = (v: unknown) => (typeof v === "string" ? v : "");
  return {
    id: s(o.id) || `hatsu-${indice + 1}`,
    nome: s(o.nome),
    teste: s(o.teste),
    caracteristicas: Array.isArray(o.caracteristicas) ? o.caracteristicas.filter((x): x is string => typeof x === "string") : [],
    mao: s(o.mao),
    grau: s(o.grau),
    condicao: s(o.condicao),
    custo_pa: typeof o.custo_pa === "number" ? o.custo_pa : null,
    efeito: s(o.efeito),
    fora_de_combate: s(o.fora_de_combate),
    condicoes_texto: s(o.condicoes_texto),
  };
}

export type CustoSugerido = {
  /** null quando falta grau ou alguma característica não é permitida. */
  custo: number | null;
  grau_pa: number;
  acrescimo: number;
  reducao: number;
  /** Menor afinidade entre as características escolhidas. */
  afinidade: number | null;
  /** O grau escolhido passa do teto que a afinidade permite. */
  acima_do_teto: boolean;
  /** Alguma característica é proibida para o tipo (afinidade 0). */
  proibida: boolean;
};

/**
 * Custo sugerido pela tabela do documento: custo do grau + acréscimo da
 * afinidade − redução da condição, com o mínimo do ruleset. Com várias
 * características, vale a de menor afinidade.
 */
export function custoSugerido(h: HatsuFicha, tipoNenId: string | null, r: Ruleset): CustoSugerido {
  const grau = r.hatsu.graus.find((g) => g.id === h.grau);
  const cond = r.hatsu.condicoes.find((c) => c.id === h.condicao);
  const afinidades = h.caracteristicas
    .map((id) => r.hatsu.caracteristicas.find((c) => c.id === id))
    .filter((c) => c !== undefined)
    .map((c) => (tipoNenId ? afinidade(r, tipoNenId, c.categoria_id) : null))
    .filter((a): a is number => a !== null);
  const af = afinidades.length > 0 ? Math.min(...afinidades) : null;
  const linha = af === null ? null : r.hatsu.afinidade_custo.find((l) => l.afinidade === af) ?? null;
  const proibida = linha !== null && !linha.permitido;
  const acrescimo = linha && linha.permitido ? linha.acrescimo_pa : 0;
  const reducao = cond?.reducao_pa ?? 0;
  const ordem = r.hatsu.graus.map((g) => g.id);
  const teto = linha?.grau_maximo ?? null;
  const acimaDoTeto = !!grau && teto !== null && ordem.indexOf(grau.id) > ordem.indexOf(teto);

  return {
    custo: grau && !proibida ? Math.max(r.hatsu.custo_minimo, grau.custo_pa + acrescimo - reducao) : null,
    grau_pa: grau?.custo_pa ?? 0,
    acrescimo,
    reducao,
    afinidade: af,
    acima_do_teto: acimaDoTeto,
    proibida,
  };
}
