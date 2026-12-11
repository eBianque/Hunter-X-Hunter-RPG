/**
 * Gerador rápido de NPC. Função pura e reproduzível: a mesma semente dá o
 * mesmo resultado. A distribuição vem da tabela `gerador` do ruleset (níveis
 * de ameaça e pesos por foco), editável pelo mestre sem tocar no código.
 *
 * Devolve só ESCOLHAS (uma ficha em rascunho). Nada derivado é guardado.
 */
import { afinidade } from "./afinidade";
import type { FichaParaCriacao } from "./criacao";
import { derive } from "./derive";
import type { HatsuFicha } from "./hatsu";
import type { Ruleset } from "./ruleset";

export type OpcoesGerador = {
  /** null = aleatória */
  origem_id: string | null;
  nivel_id: string;
  desperto: boolean;
  /** null = aleatório */
  tipo_nen_id: string | null;
  foco_id: string;
  semente: number;
};

export type Rascunho = FichaParaCriacao & {
  nome: string;
  nivel_ameaca: string;
  tags: string[];
  notas: string;
};

export type ResultadoGerador = { ficha: Rascunho; avisos: string[] };

/** PRNG pequeno e determinístico (mulberry32). */
export function criarSorteio(semente: number) {
  let a = semente >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function sortearPeso<T>(itens: T[], peso: (x: T) => number, sorteio: () => number): T | null {
  const total = itens.reduce((s, x) => s + Math.max(0, peso(x)), 0);
  if (total <= 0) return null;
  let r = sorteio() * total;
  for (const x of itens) {
    r -= Math.max(0, peso(x));
    if (r < 0) return x;
  }
  return itens[itens.length - 1];
}

export function gerarNpc(opcoes: OpcoesGerador, r: Ruleset): ResultadoGerador {
  const g = r.gerador;
  if (!g) throw new Error("O ruleset ativo não tem tabela de gerador.");
  const nivel = g.niveis.find((n) => n.id === opcoes.nivel_id) ?? g.niveis[0];
  const foco = g.focos.find((f) => f.id === opcoes.foco_id) ?? g.focos[0];
  const sorteio = criarSorteio(opcoes.semente);
  const avisos: string[] = [];
  const peso = (id: string) => foco.pesos[id] ?? 0;

  const origem =
    (opcoes.origem_id ? r.origens.find((o) => o.id === opcoes.origem_id) : null) ??
    r.origens[Math.floor(sorteio() * r.origens.length)];
  const tipo = opcoes.desperto
    ? ((opcoes.tipo_nen_id ? r.tipos_nen.find((t) => t.id === opcoes.tipo_nen_id) : null) ??
      r.tipos_nen[Math.floor(sorteio() * r.tipos_nen.length)])
    : null;

  // --- perícias ---
  const daOrigem = new Set(origem?.pericias ?? []);
  const pericias: Record<string, number> = {};
  const ativas = r.pericias.filter((p) => p.ativa);
  const total = (id: string) => {
    const p = ativas.find((x) => x.id === id)!;
    return p.base + (daOrigem.has(id) ? r.criacao.bonus_origem : 0) + (pericias[id] ?? 0);
  };
  let resta = nivel.pontos_pericia + (opcoes.desperto ? 0 : r.criacao.nao_desperto_bonus_pericia);
  while (resta >= g.passo) {
    const cabem = ativas.filter((p) => total(p.id) + g.passo <= nivel.maximo_por_pericia);
    const p = sortearPeso(
      cabem,
      (x) => peso(x.id) + g.peso_base + (daOrigem.has(x.id) ? g.peso_origem : 0),
      sorteio,
    );
    if (!p) break;
    pericias[p.id] = (pericias[p.id] ?? 0) + g.passo;
    resta -= g.passo;
  }

  // --- Nen ---
  const pericias_nen: Record<string, number> = {};
  if (opcoes.desperto) {
    const avancadas = r.pericias_nen.filter((t) => t.categoria === "avancada");
    for (let i = 0; i < nivel.tecnicas_avancadas; i++) {
      const livres = avancadas.filter((t) => !(t.id in pericias_nen));
      const t = sortearPeso(livres, (x) => peso(x.id) + g.peso_base, sorteio);
      if (t) pericias_nen[t.id] = 0;
    }
    const basicas = r.pericias_nen.filter((t) => t.categoria === "basica");
    let restaNen = nivel.pontos_nen;
    while (restaNen >= g.passo) {
      const cabem = basicas.filter((t) => t.inicio + (pericias_nen[t.id] ?? 0) + g.passo <= nivel.maximo_por_tecnica);
      const t = sortearPeso(cabem, (x) => peso(x.id) + g.peso_base, sorteio);
      if (!t) break;
      pericias_nen[t.id] = (pericias_nen[t.id] ?? 0) + g.passo;
      restaNen -= g.passo;
    }
  }

  const base: Rascunho = {
    tipo: "npc",
    nome: "",
    origem_id: origem?.id ?? null,
    tipo_nen_id: tipo?.id ?? null,
    nao_desperto: !opcoes.desperto,
    pericias,
    pericias_nen,
    habilidades: [],
    hatsu: [],
    nivel_ameaca: nivel.id,
    tags: [foco.id],
    notas: "",
  };

  // --- habilidades gerais: 1 a 3 cujo requisito o resultado cumpre ---
  const vars = derive(base, r).variaveis;
  const candidatas = r.habilidades.filter((h) => h.requisitos.every((q) => (vars[q.pericia_id] ?? 0) >= q.minimo));
  const quantas = Math.min(candidatas.length, 1 + Math.floor(sorteio() * 3));
  const escolhidas: string[] = [];
  for (let i = 0; i < quantas; i++) {
    const livres = candidatas.filter((h) => !escolhidas.includes(h.id));
    const h = sortearPeso(livres, (x) => 1 + x.requisitos.reduce((s, q) => s + peso(q.pericia_id), 0), sorteio);
    if (h) escolhidas.push(h.id);
  }
  if (candidatas.length === 0) avisos.push("Nenhuma habilidade geral tem requisito cumprido por este resultado.");
  base.habilidades = escolhidas;

  // --- semente de Hatsu coerente com o tipo de Nen ---
  if (tipo) {
    const permitidas = r.hatsu.caracteristicas
      .map((c) => ({ c, af: afinidade(r, tipo.id, c.categoria_id) ?? 0 }))
      .filter(({ af }) => r.hatsu.afinidade_custo.find((l) => l.afinidade === af)?.permitido);
    const escolha = sortearPeso(permitidas, ({ af }) => af * af, sorteio);
    if (escolha) {
      const linha = r.hatsu.afinidade_custo.find((l) => l.afinidade === escolha.af)!;
      const ordem = r.hatsu.graus.map((x) => x.id);
      let iGrau = ordem.indexOf(nivel.grau_hatsu);
      if (linha.grau_maximo) iGrau = Math.min(iGrau, ordem.indexOf(linha.grau_maximo));
      const cond = r.hatsu.condicoes.length ? r.hatsu.condicoes[Math.floor(sorteio() * r.hatsu.condicoes.length)] : null;
      const derivadoFinal = derive(base, r);
      const teste =
        [...derivadoFinal.pericias].sort((a, b) => peso(b.id) * b.total - peso(a.id) * a.total)[0]?.id ?? "";
      const semente: HatsuFicha = {
        id: "hatsu-1",
        nome: "",
        teste,
        caracteristicas: [escolha.c.id],
        mao: tipo.mao_natural,
        grau: ordem[Math.max(0, iGrau)],
        condicao: cond?.id ?? "",
        custo_pa: null,
        efeito: "",
        fora_de_combate: "",
        condicoes_texto: "",
      };
      base.hatsu = [semente];
    }
  }

  base.notas = `Gerado com foco ${foco.nome}, ${nivel.nome}, semente ${opcoes.semente}.`;
  return { ficha: base, avisos };
}
