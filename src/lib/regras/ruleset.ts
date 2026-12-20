/**
 * Formato do ruleset: a definição do sistema, guardada como UM documento JSONB
 * por revisão na tabela `rulesets`. Validado com Zod.
 *
 * Tudo é referenciado por id estável (slug). Nomes são só rótulo: renomear
 * "Luta" não muda nada nas fichas.
 *
 * Os objetos são estritos: chave desconhecida é erro (pega erro de digitação no
 * editor em vez de descartar dado em silêncio).
 */
import * as z from "zod";
import ptBR from "zod/v4/locales/pt-BR.js";
import { validarFormula } from "./formula";

// Mensagens de validação em português no editor do sistema. Importa só o
// pt-BR (z.locales traria todos os idiomas para o pacote do navegador).
z.config(ptBR());

// ---------------------------------------------------------------------------
// Peças
// ---------------------------------------------------------------------------

/** id estável: minúsculas, sem acento, palavras separadas por "_". */
export const Slug = z
  .string()
  .regex(/^[a-z][a-z0-9]*(_[a-z0-9]+)*$/, "id deve ser minúsculo, sem acento, com _ entre palavras");

const Texto = z.string();
const TextoObrigatorio = z.string().trim().min(1, "não pode ficar vazio");
const Inteiro = z.number().int();
const InteiroNaoNegativo = z.number().int().min(0);

export const GrupoPericia = z.strictObject({
  id: Slug,
  nome: TextoObrigatorio,
});

export const Pericia = z.strictObject({
  id: Slug,
  nome: TextoObrigatorio,
  grupo_id: Slug,
  base: InteiroNaoNegativo,
  /** Desativada: some das fichas, mas os pontos ficam guardados como órfãos. */
  ativa: z.boolean(),
});

export const TecnicaNen = z.strictObject({
  id: Slug,
  nome: TextoObrigatorio,
  categoria: z.enum(["basica", "avancada"]),
  /** Valor com que a técnica começa ao despertar (básica) ou ao ser liberada (avançada). */
  inicio: InteiroNaoNegativo,
  /** Custo como está no documento ("1 PA por turno", "todo o Fluxo"...). */
  custo: Texto,
});

export const Origem = z.strictObject({
  id: Slug,
  nome: TextoObrigatorio,
  /** ids das perícias que recebem o bônus de origem. */
  pericias: z.array(Slug).min(1),
});

/** Categoria do hexágono (Intensificação, Transmutação...). A ordem da lista é a ordem do hexágono. */
export const CategoriaNen = z.strictObject({
  id: Slug,
  nome: TextoObrigatorio,
});

export const Abordagem = z.strictObject({
  id: Slug,
  nome: TextoObrigatorio,
  descricao: Texto,
  /** id da abordagem que esta vence. */
  vence: Slug,
});

export const TipoNen = z.strictObject({
  id: Slug,
  nome: TextoObrigatorio,
  /** Categoria do hexágono que é o "próprio tipo" (100%). */
  categoria_id: Slug,
  /** id da abordagem do Janken que é a mão natural. */
  mao_natural: Slug,
  estilo: z.strictObject({ nome: TextoObrigatorio, efeito: Texto }),
});

export const Afinidade = z.strictObject({
  /** Afinidade por distância no hexágono: [próprio, vizinho, dois passos, oposto]. */
  por_distancia: z.array(z.number().int().min(0).max(100)).length(4),
  /** Categorias que só certos tipos alcançam (Especialização). */
  exclusivas: z.array(
    z.strictObject({
      categoria_id: Slug,
      tipos_permitidos: z.array(Slug).min(1),
      valor_para_outros: z.number().int().min(0).max(100),
    }),
  ),
});

export const Estado = z.strictObject({
  id: Slug,
  nome: TextoObrigatorio,
  o_que_e: Texto,
  em_regra: Texto,
  como_sai: Texto,
});

export const CondicaoCena = z.strictObject({
  id: Slug,
  nome: TextoObrigatorio,
  o_que_muda: Texto,
  quando_falha: Texto,
});

export const Requisito = z.strictObject({
  /** id de perícia (ou de técnica de Nen). */
  pericia_id: Slug,
  minimo: InteiroNaoNegativo,
});

export const Habilidade = z.strictObject({
  id: Slug,
  nome: TextoObrigatorio,
  categoria: TextoObrigatorio,
  requisitos: z.array(Requisito),
  custo: Texto,
  efeito: Texto,
});

export const CaracteristicaHatsu = z.strictObject({
  id: Slug,
  nome: TextoObrigatorio,
  categoria_id: Slug,
  descricao: Texto,
});

export const GrauHatsu = z.strictObject({
  id: Slug,
  nome: TextoObrigatorio,
  exemplos: Texto,
  custo_pa: InteiroNaoNegativo,
});

export const AfinidadeCustoHatsu = z.strictObject({
  afinidade: z.number().int().min(0).max(100),
  permitido: z.boolean(),
  acrescimo_pa: InteiroNaoNegativo,
  /** id do grau máximo; null = qualquer grau. */
  grau_maximo: Slug.nullable(),
});

export const CondicaoHatsu = z.strictObject({
  id: Slug,
  nome: TextoObrigatorio,
  exemplos: Texto,
  reducao_pa: InteiroNaoNegativo,
});

export const Hatsu = z.strictObject({
  caracteristicas: z.array(CaracteristicaHatsu),
  afinidade_custo: z.array(AfinidadeCustoHatsu),
  /** Do mais fraco para o mais forte. */
  graus: z.array(GrauHatsu).min(1),
  condicoes: z.array(CondicaoHatsu),
  custo_minimo: InteiroNaoNegativo,
});

export const DanoBase = z.strictObject({
  id: Slug,
  nome: TextoObrigatorio,
  dado: TextoObrigatorio,
  soma_bonus_dano: z.boolean(),
});

export const Arredondamento = z.enum(["baixo", "cima", "proximo", "nenhum"]);

export const FormulaAtributo = z.strictObject({
  id: Slug,
  nome: TextoObrigatorio,
  expressao: TextoObrigatorio,
  arredondamento: Arredondamento,
  se_zerar: Texto,
  nota: Texto,
});

export const FormulaPorPericia = z.strictObject({
  expressao: TextoObrigatorio,
  arredondamento: Arredondamento,
});

export const Criacao = z.strictObject({
  pontos_pericia: InteiroNaoNegativo,
  maximo_por_pericia: InteiroNaoNegativo,
  /** Se o máximo vale para o total (base + origem + comprados) ou só para os comprados. */
  maximo_aplica_a: z.enum(["total", "comprados"]),
  bonus_origem: Inteiro,
  pontos_nen: InteiroNaoNegativo,
  nen_so_basicas: z.boolean(),
  /** Máximo do valor final de cada técnica de Nen. */
  maximo_por_tecnica: InteiroNaoNegativo,
  tecnicas_avancadas: InteiroNaoNegativo,
  habilidades_hatsu: InteiroNaoNegativo,
  /** null = decisão do mestre, sem limite padrão. */
  habilidades_gerais: InteiroNaoNegativo.nullable(),
  nao_desperto_bonus_pericia: InteiroNaoNegativo,
});

/** Nível de ameaça: quanto o gerador distribui. */
export const NivelAmeaca = z.strictObject({
  id: Slug,
  nome: TextoObrigatorio,
  pontos_pericia: InteiroNaoNegativo,
  maximo_por_pericia: InteiroNaoNegativo,
  pontos_nen: InteiroNaoNegativo,
  maximo_por_tecnica: InteiroNaoNegativo,
  tecnicas_avancadas: InteiroNaoNegativo,
  /** Grau de Hatsu do nível (do documento). O gerador não usa mais: a ficha não tem grau. */
  grau_hatsu: Slug,
});

/** Foco do gerador: peso de cada perícia ou técnica de Nen. */
export const FocoGerador = z.strictObject({
  id: Slug,
  nome: TextoObrigatorio,
  pesos: z.record(Slug, z.number().min(0)),
});

export const Gerador = z.strictObject({
  /** true enquanto os números não forem definidos pelo mestre. */
  provisorio: z.boolean(),
  /** Peso de qualquer perícia fora do foco (espalha um pouco os pontos). */
  peso_base: z.number().min(0),
  /** Peso extra das perícias da origem. */
  peso_origem: z.number().min(0),
  /** Tamanho de cada compra de pontos. */
  passo: z.number().int().min(1),
  niveis: z.array(NivelAmeaca).min(1),
  focos: z.array(FocoGerador).min(1),
});

// ---------------------------------------------------------------------------
// Variáveis reservadas nas fórmulas
// ---------------------------------------------------------------------------

/** 1 se o personagem despertou o Nen, 0 se não. */
export const VAR_DESPERTO = "desperto";
/** Total da perícia, só dentro das fórmulas por perícia (Difícil, Extremo). */
export const VAR_PERICIA = "pericia";
const RESERVADAS = new Set([VAR_DESPERTO, VAR_PERICIA]);

// ---------------------------------------------------------------------------
// O ruleset
// ---------------------------------------------------------------------------

const RulesetBase = z.strictObject({
  formato: z.literal(1),
  grupos_pericia: z.array(GrupoPericia).min(1),
  pericias: z.array(Pericia).min(1),
  pericias_nen: z.array(TecnicaNen),
  origens: z.array(Origem),
  categorias_nen: z.array(CategoriaNen),
  afinidade: Afinidade,
  tipos_nen: z.array(TipoNen),
  janken: z.strictObject({ abordagens: z.array(Abordagem) }),
  estados: z.array(Estado),
  condicoes_cena: z.array(CondicaoCena),
  habilidades: z.array(Habilidade),
  hatsu: Hatsu,
  dano_base: z.array(DanoBase),
  formulas: z.strictObject({
    atributos: z.array(FormulaAtributo),
    dificil: FormulaPorPericia,
    extremo: FormulaPorPericia,
  }),
  /** Constantes nomeadas, usáveis nas fórmulas. */
  constantes: z.record(Slug, z.number()),
  criacao: Criacao,
  /** Tabela de pesos do gerador rápido. Opcional até o mestre definir. */
  gerador: Gerador.optional(),
});

export type Ruleset = z.infer<typeof RulesetBase>;
export type PericiaDef = z.infer<typeof Pericia>;
export type TecnicaNenDef = z.infer<typeof TecnicaNen>;
export type OrigemDef = z.infer<typeof Origem>;
export type TipoNenDef = z.infer<typeof TipoNen>;
export type HabilidadeDef = z.infer<typeof Habilidade>;
export type FormulaAtributoDef = z.infer<typeof FormulaAtributo>;
export type ModoArredondamento = z.infer<typeof Arredondamento>;
export type GeradorDef = z.infer<typeof Gerador>;
export type NivelAmeacaDef = z.infer<typeof NivelAmeaca>;

/** Nomes que as fórmulas de atributo podem usar. */
export function variaveisDeAtributo(r: Pick<Ruleset, "pericias" | "pericias_nen" | "constantes">) {
  return new Set<string>([
    ...r.pericias.filter((p) => p.ativa).map((p) => p.id),
    ...r.pericias_nen.map((t) => t.id),
    ...Object.keys(r.constantes),
    VAR_DESPERTO,
  ]);
}

/** Nomes que as fórmulas por perícia (Difícil/Extremo) podem usar. */
export function variaveisPorPericia(r: Pick<Ruleset, "constantes">) {
  return new Set<string>([...Object.keys(r.constantes), VAR_PERICIA]);
}

function duplicados(ids: string[]): string[] {
  const vistos = new Set<string>();
  const dup = new Set<string>();
  for (const id of ids) (vistos.has(id) ? dup : vistos).add(id);
  return [...dup];
}

/** Schema completo: estrutura + referências cruzadas + fórmulas que compilam. */
export const RulesetSchema = RulesetBase.superRefine((r, ctx) => {
  const erro = (caminho: (string | number)[], mensagem: string) =>
    ctx.addIssue({ code: "custom", path: caminho, message: mensagem });

  // ids únicos em cada lista
  const listas: [keyof Ruleset, { id: string }[]][] = [
    ["grupos_pericia", r.grupos_pericia],
    ["pericias", r.pericias],
    ["pericias_nen", r.pericias_nen],
    ["origens", r.origens],
    ["categorias_nen", r.categorias_nen],
    ["tipos_nen", r.tipos_nen],
    ["estados", r.estados],
    ["condicoes_cena", r.condicoes_cena],
    ["habilidades", r.habilidades],
    ["dano_base", r.dano_base],
  ];
  for (const [nome, lista] of listas) {
    for (const id of duplicados(lista.map((x) => x.id))) {
      erro([nome], `id repetido: "${id}"`);
    }
  }
  for (const id of duplicados(r.janken.abordagens.map((a) => a.id))) {
    erro(["janken", "abordagens"], `id repetido: "${id}"`);
  }
  for (const id of duplicados(r.formulas.atributos.map((a) => a.id))) {
    erro(["formulas", "atributos"], `id repetido: "${id}"`);
  }

  // perícias, técnicas e constantes dividem o mesmo espaço de nomes nas fórmulas
  const nomesDeVariavel = [
    ...r.pericias.map((p) => p.id),
    ...r.pericias_nen.map((t) => t.id),
    ...Object.keys(r.constantes),
  ];
  for (const id of duplicados(nomesDeVariavel)) {
    erro(["pericias"], `"${id}" é usado por mais de uma perícia, técnica ou constante`);
  }
  for (const id of nomesDeVariavel) {
    if (RESERVADAS.has(id)) erro(["pericias"], `"${id}" é um nome reservado das fórmulas`);
  }

  // referências
  const grupos = new Set(r.grupos_pericia.map((g) => g.id));
  const pericias = new Set(r.pericias.map((p) => p.id));
  const periciasEtecnicas = new Set([...pericias, ...r.pericias_nen.map((t) => t.id)]);
  const categorias = new Set(r.categorias_nen.map((c) => c.id));
  const abordagens = new Set(r.janken.abordagens.map((a) => a.id));
  const tipos = new Set(r.tipos_nen.map((t) => t.id));
  const graus = new Set(r.hatsu.graus.map((g) => g.id));

  r.pericias.forEach((p, i) => {
    if (!grupos.has(p.grupo_id)) erro(["pericias", i, "grupo_id"], `grupo "${p.grupo_id}" não existe`);
  });
  r.origens.forEach((o, i) => {
    o.pericias.forEach((id, j) => {
      if (!pericias.has(id)) erro(["origens", i, "pericias", j], `perícia "${id}" não existe`);
    });
    for (const id of duplicados(o.pericias)) {
      erro(["origens", i, "pericias"], `perícia "${id}" aparece duas vezes`);
    }
  });
  r.tipos_nen.forEach((t, i) => {
    if (!categorias.has(t.categoria_id)) erro(["tipos_nen", i, "categoria_id"], `categoria "${t.categoria_id}" não existe`);
    if (!abordagens.has(t.mao_natural)) erro(["tipos_nen", i, "mao_natural"], `abordagem "${t.mao_natural}" não existe`);
  });
  r.janken.abordagens.forEach((a, i) => {
    if (!abordagens.has(a.vence)) erro(["janken", "abordagens", i, "vence"], `abordagem "${a.vence}" não existe`);
  });
  r.afinidade.exclusivas.forEach((e, i) => {
    if (!categorias.has(e.categoria_id)) erro(["afinidade", "exclusivas", i], `categoria "${e.categoria_id}" não existe`);
    e.tipos_permitidos.forEach((t) => {
      if (!tipos.has(t)) erro(["afinidade", "exclusivas", i], `tipo de Nen "${t}" não existe`);
    });
  });
  r.habilidades.forEach((h, i) => {
    h.requisitos.forEach((q, j) => {
      if (!periciasEtecnicas.has(q.pericia_id)) {
        erro(["habilidades", i, "requisitos", j], `perícia "${q.pericia_id}" não existe`);
      }
    });
  });
  r.hatsu.caracteristicas.forEach((c, i) => {
    if (!categorias.has(c.categoria_id)) erro(["hatsu", "caracteristicas", i], `categoria "${c.categoria_id}" não existe`);
  });
  r.hatsu.afinidade_custo.forEach((a, i) => {
    if (a.grau_maximo !== null && !graus.has(a.grau_maximo)) {
      erro(["hatsu", "afinidade_custo", i, "grau_maximo"], `grau "${a.grau_maximo}" não existe`);
    }
  });

  if (r.gerador) {
    const pesaveis = new Set([...pericias, ...r.pericias_nen.map((t) => t.id)]);
    for (const id of duplicados(r.gerador.niveis.map((n) => n.id))) {
      erro(["gerador", "niveis"], `id repetido: "${id}"`);
    }
    for (const id of duplicados(r.gerador.focos.map((f) => f.id))) {
      erro(["gerador", "focos"], `id repetido: "${id}"`);
    }
    r.gerador.niveis.forEach((n, i) => {
      if (!graus.has(n.grau_hatsu)) erro(["gerador", "niveis", i, "grau_hatsu"], `grau "${n.grau_hatsu}" não existe`);
    });
    r.gerador.focos.forEach((f, i) => {
      for (const id of Object.keys(f.pesos)) {
        if (!pesaveis.has(id)) erro(["gerador", "focos", i, "pesos"], `perícia ou técnica "${id}" não existe`);
      }
    });
  }

  // fórmulas compilam e só usam variáveis que existem
  const varsAtributo = variaveisDeAtributo(r);
  const varsPericia = variaveisPorPericia(r);
  r.formulas.atributos.forEach((f, i) => {
    const v = validarFormula(f.expressao, varsAtributo, r.constantes);
    if (!v.ok) v.erros.forEach((e) => erro(["formulas", "atributos", i, "expressao"], `${f.nome}: ${e.mensagem}`));
  });
  for (const chave of ["dificil", "extremo"] as const) {
    const v = validarFormula(r.formulas[chave].expressao, varsPericia, r.constantes);
    if (!v.ok) v.erros.forEach((e) => erro(["formulas", chave, "expressao"], `${chave}: ${e.mensagem}`));
  }
});

export type ResultadoRuleset =
  | { ok: true; ruleset: Ruleset }
  | { ok: false; erros: { caminho: string; mensagem: string }[] };

/** Valida um JSON qualquer como ruleset, com mensagens legíveis. */
export function validarRuleset(dados: unknown): ResultadoRuleset {
  const r = RulesetSchema.safeParse(dados);
  if (r.success) return { ok: true, ruleset: r.data };
  return {
    ok: false,
    erros: r.error.issues.map((i) => ({
      caminho: i.path.map(String).join("."),
      mensagem: i.message,
    })),
  };
}

/** Lança se o ruleset for inválido. Para seed e testes. */
export function lerRuleset(dados: unknown): Ruleset {
  const r = validarRuleset(dados);
  if (!r.ok) {
    throw new Error(
      "Ruleset inválido:\n" + r.erros.map((e) => `  ${e.caminho}: ${e.mensagem}`).join("\n"),
    );
  }
  return r.ruleset;
}

