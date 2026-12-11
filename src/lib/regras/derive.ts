/**
 * derive(ficha, ruleset): a única fonte de todo valor derivado.
 *
 * Função PURA: não lê banco, não lê relógio, não guarda nada, não altera as
 * entradas. Recebe as escolhas da ficha e o ruleset ATIVO e devolve totais,
 * Difícil/Extremo, atributos (Vida, PE, Aura, Fluxo, RD do Ten, bônus de dano),
 * valores de Nen, requisitos de habilidade e pontos órfãos.
 *
 * Nada do que sai daqui pode ser gravado. Ver CLAUDE.md.
 */
import type { FichaRow } from "@/lib/db/tipos";
import {
  arredondar,
  avaliarNo,
  ErroDeCalculo,
  FormulaInvalida,
  parsear,
  type No,
} from "./formula";
import {
  VAR_DESPERTO,
  VAR_PERICIA,
  type FormulaAtributoDef,
  type HabilidadeDef,
  type Ruleset,
  type TipoNenDef,
} from "./ruleset";

/** O que derive precisa da ficha: só escolhas. */
export type FichaParaCalculo = Pick<
  FichaRow,
  "tipo" | "origem_id" | "tipo_nen_id" | "nao_desperto" | "pericias" | "pericias_nen" | "habilidades"
>;

/** Resultado de uma fórmula: número, ou a explicação de por que não deu. */
export type Valor = { valor: number; erro: null } | { valor: null; erro: string };

export type PericiaDerivada = {
  id: string;
  nome: string;
  grupo_id: string;
  base: number;
  origem: number;
  comprados: number;
  total: number;
  dificil: Valor;
  extremo: Valor;
};

export type TecnicaDerivada = {
  id: string;
  nome: string;
  categoria: "basica" | "avancada";
  custo: string;
  liberada: boolean;
  inicio: number;
  comprados: number;
  /** null = bloqueada (avançada não liberada). Não desperto: 0 em todas. */
  valor: number | null;
  dificil: Valor | null;
  extremo: Valor | null;
};

export type AtributoDerivado = {
  id: string;
  nome: string;
  se_zerar: string;
  nota: string;
} & Valor;

export type RequisitoDerivado = {
  pericia_id: string;
  nome: string;
  minimo: number;
  atual: number;
  ok: boolean;
};

export type HabilidadeDerivada = Omit<HabilidadeDef, "requisitos"> & {
  requisitos: RequisitoDerivado[];
  cumpre: boolean;
};

export type Derivado = {
  desperto: boolean;
  origem: { id: string; nome: string; pericias: string[] } | null;
  tipo_nen: TipoNenDef | null;
  pericias: PericiaDerivada[];
  grupos: { id: string; nome: string; pericias: PericiaDerivada[] }[];
  tecnicas: TecnicaDerivada[];
  atributos: AtributoDerivado[];
  habilidades: HabilidadeDerivada[];
  orfaos: {
    /** Pontos guardados sob id de perícia que não existe (ou está desativada). */
    pericias: { id: string; nome: string | null; pontos: number }[];
    pericias_nen: { id: string; pontos: number }[];
    habilidades: string[];
    origem_id: string | null;
    tipo_nen_id: string | null;
  };
  /** Valores que as fórmulas enxergam (para a pré-visualização do editor). */
  variaveis: Record<string, number>;
};

// ---------------------------------------------------------------------------

function compilar(expressao: string): { arvore: No } | { erro: string } {
  try {
    return { arvore: parsear(expressao) };
  } catch (e) {
    if (e instanceof FormulaInvalida) return { erro: `fórmula inválida: ${e.message}` };
    throw e;
  }
}

function calcular(
  compilada: { arvore: No } | { erro: string },
  modo: FormulaAtributoDef["arredondamento"],
  valores: Readonly<Record<string, number>>,
): Valor {
  if ("erro" in compilada) return { valor: null, erro: compilada.erro };
  try {
    return { valor: arredondar(avaliarNo(compilada.arvore, valores), modo), erro: null };
  } catch (e) {
    if (e instanceof ErroDeCalculo) return { valor: null, erro: e.message };
    throw e;
  }
}

function tem(obj: object, chave: string): boolean {
  return Object.prototype.hasOwnProperty.call(obj, chave);
}

// ---------------------------------------------------------------------------

export function derive(ficha: FichaParaCalculo, ruleset: Ruleset): Derivado {
  const desperto = !ficha.nao_desperto;
  const comprados = ficha.pericias ?? {};
  const compradosNen = ficha.pericias_nen ?? {};

  const origemDef = ficha.origem_id
    ? (ruleset.origens.find((o) => o.id === ficha.origem_id) ?? null)
    : null;
  const daOrigem = new Set(origemDef?.pericias ?? []);
  const tipoNen = ficha.tipo_nen_id
    ? (ruleset.tipos_nen.find((t) => t.id === ficha.tipo_nen_id) ?? null)
    : null;

  const fDificil = compilar(ruleset.formulas.dificil.expressao);
  const fExtremo = compilar(ruleset.formulas.extremo.expressao);
  const porPericia = (total: number) => {
    const v = { ...ruleset.constantes, [VAR_PERICIA]: total };
    return {
      dificil: calcular(fDificil, ruleset.formulas.dificil.arredondamento, v),
      extremo: calcular(fExtremo, ruleset.formulas.extremo.arredondamento, v),
    };
  };

  // --- perícias (só as ativas, na ordem do ruleset) ---
  const pericias: PericiaDerivada[] = ruleset.pericias
    .filter((p) => p.ativa)
    .map((p) => {
      const c = comprados[p.id] ?? 0;
      const o = daOrigem.has(p.id) ? ruleset.criacao.bonus_origem : 0;
      const total = p.base + o + c;
      return {
        id: p.id,
        nome: p.nome,
        grupo_id: p.grupo_id,
        base: p.base,
        origem: o,
        comprados: c,
        total,
        ...porPericia(total),
      };
    });

  // --- técnicas de Nen ---
  // Básica: liberada ao despertar. Avançada: liberada quando o id dela está no
  // mapa pericias_nen (mesmo com 0 pontos). Não desperto: 0 em todas.
  const tecnicas: TecnicaDerivada[] = ruleset.pericias_nen.map((t) => {
    const c = compradosNen[t.id] ?? 0;
    const liberada = desperto && (t.categoria === "basica" || tem(compradosNen, t.id));
    const valor = !desperto ? 0 : liberada ? t.inicio + c : null;
    const dx = valor === null ? null : porPericia(valor);
    return {
      id: t.id,
      nome: t.nome,
      categoria: t.categoria,
      custo: t.custo,
      liberada,
      inicio: t.inicio,
      comprados: c,
      valor,
      dificil: dx?.dificil ?? null,
      extremo: dx?.extremo ?? null,
    };
  });

  // --- variáveis das fórmulas ---
  const variaveis: Record<string, number> = { ...ruleset.constantes };
  for (const p of pericias) variaveis[p.id] = p.total;
  for (const t of tecnicas) variaveis[t.id] = t.valor ?? 0;
  variaveis[VAR_DESPERTO] = desperto ? 1 : 0;

  // --- atributos ---
  const atributos: AtributoDerivado[] = ruleset.formulas.atributos.map((f) => ({
    id: f.id,
    nome: f.nome,
    se_zerar: f.se_zerar,
    nota: f.nota,
    ...calcular(compilar(f.expressao), f.arredondamento, variaveis),
  }));

  // --- habilidades escolhidas ---
  const nomeDe = new Map<string, string>([
    ...ruleset.pericias.map((p) => [p.id, p.nome] as const),
    ...ruleset.pericias_nen.map((t) => [t.id, t.nome] as const),
  ]);
  const habilidadesInexistentes: string[] = [];
  const habilidades: HabilidadeDerivada[] = [];
  for (const id of ficha.habilidades ?? []) {
    const def = ruleset.habilidades.find((h) => h.id === id);
    if (!def) {
      habilidadesInexistentes.push(id);
      continue;
    }
    const requisitos = def.requisitos.map((q) => {
      const atual = variaveis[q.pericia_id] ?? 0;
      return {
        pericia_id: q.pericia_id,
        nome: nomeDe.get(q.pericia_id) ?? q.pericia_id,
        minimo: q.minimo,
        atual,
        ok: atual >= q.minimo,
      };
    });
    habilidades.push({ ...def, requisitos, cumpre: requisitos.every((q) => q.ok) });
  }

  // --- órfãos ---
  const ativas = new Set(pericias.map((p) => p.id));
  const tecnicasIds = new Set(ruleset.pericias_nen.map((t) => t.id));
  const orfaosPericias = Object.entries(comprados)
    .filter(([id]) => !ativas.has(id))
    .map(([id, pontos]) => ({ id, nome: nomeDe.get(id) ?? null, pontos }));
  const orfaosNen = Object.entries(compradosNen)
    .filter(([id]) => !tecnicasIds.has(id))
    .map(([id, pontos]) => ({ id, pontos }));

  return {
    desperto,
    origem: origemDef ? { id: origemDef.id, nome: origemDef.nome, pericias: [...origemDef.pericias] } : null,
    tipo_nen: tipoNen,
    pericias,
    grupos: ruleset.grupos_pericia.map((g) => ({
      id: g.id,
      nome: g.nome,
      pericias: pericias.filter((p) => p.grupo_id === g.id),
    })),
    tecnicas,
    atributos,
    habilidades,
    orfaos: {
      pericias: orfaosPericias,
      pericias_nen: orfaosNen,
      habilidades: habilidadesInexistentes,
      origem_id: ficha.origem_id && !origemDef ? ficha.origem_id : null,
      tipo_nen_id: ficha.tipo_nen_id && !tipoNen ? ficha.tipo_nen_id : null,
    },
    variaveis,
  };
}

/** Atalho para pegar um atributo pelo id (ex.: "vida"). */
export function atributo(d: Derivado, id: string): AtributoDerivado | undefined {
  return d.atributos.find((a) => a.id === id);
}
