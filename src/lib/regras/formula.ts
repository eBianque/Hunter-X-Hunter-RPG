/**
 * Avaliador de fórmulas do ruleset: tokenizador + descida recursiva.
 *
 * PROIBIDO eval, new Function ou qualquer execução de string como código.
 * A fórmula vira uma árvore (AST) e a árvore é percorrida à mão.
 *
 * Gramática:
 *   expr     := termo (('+' | '-') termo)*
 *   termo    := unario (('*' | '/') unario)*
 *   unario   := ('-' | '+') unario | primario
 *   primario := NUMERO | FUNCAO '(' args ')' | VARIAVEL | '(' expr ')'
 *   args     := expr ((';' | ',') expr)*
 *
 * Números usam ponto decimal (2.5). Argumentos separados por ';' ou ','.
 * Funções: MIN, MAX, PISO, TETO, ARRED (maiúsculas ou minúsculas).
 * Variáveis: ids do ruleset. Maiúsculas e acentos são ignorados na busca,
 * então "Força" encontra a perícia de id "forca".
 */

export type No =
  | { tipo: "num"; valor: number; pos: number }
  | { tipo: "var"; nome: string; original: string; pos: number }
  | { tipo: "neg"; arg: No; pos: number }
  | { tipo: "bin"; op: "+" | "-" | "*" | "/"; esq: No; dir: No; pos: number }
  | { tipo: "fn"; nome: NomeFuncao; args: No[]; pos: number };

export type ErroDeFormula = { mensagem: string; posicao: number };

export class FormulaInvalida extends Error {
  constructor(
    mensagem: string,
    public readonly posicao: number,
  ) {
    super(mensagem);
    this.name = "FormulaInvalida";
  }
}

/** Erro em tempo de cálculo (ex.: divisão por uma perícia que vale 0). */
export class ErroDeCalculo extends Error {
  constructor(mensagem: string) {
    super(mensagem);
    this.name = "ErroDeCalculo";
  }
}

// ---------------------------------------------------------------------------
// Funções
// ---------------------------------------------------------------------------

const FUNCOES = {
  MIN: { min: 1, max: Infinity },
  MAX: { min: 1, max: Infinity },
  PISO: { min: 1, max: 1 },
  TETO: { min: 1, max: 1 },
  ARRED: { min: 1, max: 2 },
} as const;

export type NomeFuncao = keyof typeof FUNCOES;
export const NOMES_DE_FUNCOES = Object.keys(FUNCOES) as NomeFuncao[];

/**
 * Corrige o ruído de ponto flutuante antes de arredondar
 * (0.29 * 100 = 28.999999999999996 tem que virar 29, não 28).
 */
export function semRuido(x: number): number {
  return Math.round(x * 1e9) / 1e9;
}

export function piso(x: number): number {
  return Math.floor(semRuido(x));
}

export function teto(x: number): number {
  return Math.ceil(semRuido(x));
}

/** Arredonda para o mais próximo; metade vai para longe do zero (2.5 → 3). */
export function arred(x: number, casas = 0): number {
  const fator = 10 ** casas;
  const y = semRuido(x * fator);
  return (Math.sign(y) * Math.round(Math.abs(y))) / fator;
}

export type ModoDeArredondar = "baixo" | "cima" | "proximo" | "nenhum";

/** Arredondamento final de uma fórmula do ruleset. */
export function arredondar(x: number, modo: ModoDeArredondar): number {
  switch (modo) {
    case "baixo":
      return piso(x);
    case "cima":
      return teto(x);
    case "proximo":
      return arred(x);
    case "nenhum":
      return semRuido(x);
  }
}

// ---------------------------------------------------------------------------
// Normalização de nomes de variável
// ---------------------------------------------------------------------------

export function normalizarNome(nome: string): string {
  return nome
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase();
}

// ---------------------------------------------------------------------------
// Tokenizador
// ---------------------------------------------------------------------------

type Token =
  | { tipo: "num"; valor: number; pos: number; texto: string }
  | { tipo: "id"; texto: string; pos: number }
  | { tipo: "op"; texto: "+" | "-" | "*" | "/"; pos: number }
  | { tipo: "abre" | "fecha" | "sep"; texto: string; pos: number }
  | { tipo: "fim"; texto: ""; pos: number };

const RE_NUMERO = /^\d+(\.\d+)?/;
const RE_ID = /^[\p{L}_][\p{L}\p{N}_]*/u;

function tokenizar(texto: string): Token[] {
  const tokens: Token[] = [];
  let i = 0;
  while (i < texto.length) {
    const c = texto[i];
    if (/\s/.test(c)) {
      i++;
      continue;
    }
    const resto = texto.slice(i);
    const num = RE_NUMERO.exec(resto);
    if (num) {
      if (/^[\p{L}_]/u.test(resto.slice(num[0].length))) {
        throw new FormulaInvalida(
          `"${num[0]}${resto.slice(num[0].length).match(RE_ID)?.[0] ?? ""}" não é número nem variável`,
          i,
        );
      }
      tokens.push({ tipo: "num", valor: Number(num[0]), pos: i, texto: num[0] });
      i += num[0].length;
      continue;
    }
    const id = RE_ID.exec(resto);
    if (id) {
      tokens.push({ tipo: "id", texto: id[0], pos: i });
      i += id[0].length;
      continue;
    }
    if (c === "+" || c === "-" || c === "*" || c === "/") {
      tokens.push({ tipo: "op", texto: c, pos: i });
    } else if (c === "(") {
      tokens.push({ tipo: "abre", texto: c, pos: i });
    } else if (c === ")") {
      tokens.push({ tipo: "fecha", texto: c, pos: i });
    } else if (c === ";" || c === ",") {
      tokens.push({ tipo: "sep", texto: c, pos: i });
    } else {
      throw new FormulaInvalida(`caractere "${c}" não é permitido`, i);
    }
    i++;
  }
  tokens.push({ tipo: "fim", texto: "", pos: texto.length });
  return tokens;
}

// ---------------------------------------------------------------------------
// Parser (descida recursiva)
// ---------------------------------------------------------------------------

class Parser {
  private i = 0;
  constructor(private readonly tokens: Token[]) {}

  private atual(): Token {
    return this.tokens[this.i];
  }

  private avancar(): Token {
    return this.tokens[this.i++];
  }

  analisar(): No {
    if (this.atual().tipo === "fim") {
      throw new FormulaInvalida("fórmula vazia", 0);
    }
    const no = this.expr();
    const t = this.atual();
    if (t.tipo !== "fim") {
      throw new FormulaInvalida(
        t.tipo === "fecha"
          ? `parêntese ")" sobrando`
          : t.tipo === "sep"
            ? `"${t.texto}" só separa argumentos de função`
            : `esperava um operador antes de "${t.texto}"`,
        t.pos,
      );
    }
    return no;
  }

  private expr(): No {
    let esq = this.termo();
    for (;;) {
      const t = this.atual();
      if (t.tipo === "op" && (t.texto === "+" || t.texto === "-")) {
        this.avancar();
        esq = { tipo: "bin", op: t.texto, esq, dir: this.termo(), pos: t.pos };
      } else {
        return esq;
      }
    }
  }

  private termo(): No {
    let esq = this.unario();
    for (;;) {
      const t = this.atual();
      if (t.tipo === "op" && (t.texto === "*" || t.texto === "/")) {
        this.avancar();
        esq = { tipo: "bin", op: t.texto, esq, dir: this.unario(), pos: t.pos };
      } else {
        return esq;
      }
    }
  }

  private unario(): No {
    const t = this.atual();
    if (t.tipo === "op" && (t.texto === "-" || t.texto === "+")) {
      this.avancar();
      const arg = this.unario();
      return t.texto === "-" ? { tipo: "neg", arg, pos: t.pos } : arg;
    }
    return this.primario();
  }

  private primario(): No {
    const t = this.avancar();
    switch (t.tipo) {
      case "num":
        return { tipo: "num", valor: t.valor, pos: t.pos };
      case "abre": {
        const dentro = this.expr();
        const f = this.avancar();
        if (f.tipo !== "fecha") {
          throw new FormulaInvalida(`faltou fechar o parêntese aberto aqui`, t.pos);
        }
        return dentro;
      }
      case "id": {
        if (this.atual().tipo === "abre") return this.funcao(t);
        return { tipo: "var", nome: normalizarNome(t.texto), original: t.texto, pos: t.pos };
      }
      case "fim":
        throw new FormulaInvalida("a fórmula terminou no meio de uma conta", t.pos);
      case "fecha":
        throw new FormulaInvalida(`")" fora de lugar`, t.pos);
      case "sep":
        throw new FormulaInvalida(`"${t.texto}" só separa argumentos de função`, t.pos);
      case "op":
        throw new FormulaInvalida(`esperava um valor antes de "${t.texto}"`, t.pos);
    }
  }

  private funcao(t: Extract<Token, { tipo: "id" }>): No {
    const nome = t.texto.toUpperCase();
    if (!(nome in FUNCOES)) {
      throw new FormulaInvalida(
        `função "${t.texto}" não existe (use ${NOMES_DE_FUNCOES.join(", ")})`,
        t.pos,
      );
    }
    this.avancar(); // "("
    const args: No[] = [];
    if (this.atual().tipo === "fecha") {
      this.avancar();
    } else {
      for (;;) {
        args.push(this.expr());
        const s = this.avancar();
        if (s.tipo === "sep") continue;
        if (s.tipo === "fecha") break;
        throw new FormulaInvalida(
          s.tipo === "fim"
            ? `faltou fechar o parêntese de ${nome}`
            : `esperava ";" ou ")" em ${nome}`,
          s.pos,
        );
      }
    }
    const { min, max } = FUNCOES[nome as NomeFuncao];
    if (args.length < min || args.length > max) {
      const esperado =
        min === max ? `${min}` : max === Infinity ? `pelo menos ${min}` : `de ${min} a ${max}`;
      throw new FormulaInvalida(
        `${nome} recebe ${esperado} argumento(s), recebeu ${args.length}`,
        t.pos,
      );
    }
    return { tipo: "fn", nome: nome as NomeFuncao, args, pos: t.pos };
  }
}

/** Converte texto em árvore. Lança FormulaInvalida com a posição do erro. */
export function parsear(texto: string): No {
  return new Parser(tokenizar(texto)).analisar();
}

// ---------------------------------------------------------------------------
// Avaliação
// ---------------------------------------------------------------------------

export function avaliarNo(no: No, valores: Readonly<Record<string, number>>): number {
  switch (no.tipo) {
    case "num":
      return no.valor;
    case "var": {
      // Só propriedade própria e numérica: "constructor", "toString" etc. não
      // podem vazar do protótipo do objeto.
      const v = Object.prototype.hasOwnProperty.call(valores, no.nome)
        ? valores[no.nome]
        : undefined;
      if (typeof v !== "number" || Number.isNaN(v)) {
        throw new ErroDeCalculo(`variável "${no.original}" não existe`);
      }
      return v;
    }
    case "neg":
      return -avaliarNo(no.arg, valores);
    case "bin": {
      const a = avaliarNo(no.esq, valores);
      const b = avaliarNo(no.dir, valores);
      switch (no.op) {
        case "+":
          return a + b;
        case "-":
          return a - b;
        case "*":
          return a * b;
        case "/":
          if (b === 0) throw new ErroDeCalculo("divisão por zero");
          return a / b;
      }
    }
    case "fn": {
      const args = no.args.map((a) => avaliarNo(a, valores));
      switch (no.nome) {
        case "MIN":
          return Math.min(...args);
        case "MAX":
          return Math.max(...args);
        case "PISO":
          return piso(args[0]);
        case "TETO":
          return teto(args[0]);
        case "ARRED":
          return arred(args[0], args[1] === undefined ? 0 : piso(args[1]));
      }
    }
  }
}

/** Atalho: parseia e avalia. Lança FormulaInvalida ou ErroDeCalculo. */
export function avaliar(texto: string, valores: Readonly<Record<string, number>>): number {
  return avaliarNo(parsear(texto), valores);
}

// ---------------------------------------------------------------------------
// Validação (usada antes de salvar uma fórmula)
// ---------------------------------------------------------------------------

export type ResultadoValidacao =
  | { ok: true; arvore: No; variaveis: string[] }
  | { ok: false; erros: ErroDeFormula[] };

/**
 * Valida uma fórmula contra as variáveis disponíveis.
 * Bloqueia: erro de sintaxe, variável inexistente, divisão por constante zero.
 *
 * @param variaveis   nomes (já normalizados) que a fórmula pode usar
 * @param constantes  valores que são fixos (constantes do ruleset); usados para
 *                    detectar divisão por algo que sempre vale zero
 */
export function validarFormula(
  texto: string,
  variaveis: ReadonlySet<string>,
  constantes: Readonly<Record<string, number>> = {},
): ResultadoValidacao {
  let arvore: No;
  try {
    arvore = parsear(texto);
  } catch (e) {
    if (e instanceof FormulaInvalida) {
      return { ok: false, erros: [{ mensagem: e.message, posicao: e.posicao }] };
    }
    throw e;
  }

  const erros: ErroDeFormula[] = [];
  const usadas = new Set<string>();

  const visitar = (no: No) => {
    switch (no.tipo) {
      case "num":
        return;
      case "var":
        usadas.add(no.nome);
        if (!variaveis.has(no.nome)) {
          const sugestao = sugerir(no.nome, variaveis);
          erros.push({
            mensagem:
              `variável "${no.original}" não existe` +
              (sugestao ? ` (você quis dizer "${sugestao}"?)` : ""),
            posicao: no.pos,
          });
        }
        return;
      case "neg":
        return visitar(no.arg);
      case "bin":
        visitar(no.esq);
        visitar(no.dir);
        if (no.op === "/") {
          const divisor = valorConstante(no.dir, constantes);
          if (divisor === 0) {
            erros.push({ mensagem: "divisão por uma constante que vale zero", posicao: no.pos });
          }
        }
        return;
      case "fn":
        no.args.forEach(visitar);
        return;
    }
  };
  visitar(arvore);

  return erros.length > 0
    ? { ok: false, erros }
    : { ok: true, arvore, variaveis: [...usadas] };
}

/** Valor da subárvore se ela só depender de números e constantes; senão null. */
function valorConstante(no: No, constantes: Readonly<Record<string, number>>): number | null {
  const deps: string[] = [];
  const coletar = (n: No) => {
    if (n.tipo === "var") deps.push(n.nome);
    else if (n.tipo === "neg") coletar(n.arg);
    else if (n.tipo === "bin") {
      coletar(n.esq);
      coletar(n.dir);
    } else if (n.tipo === "fn") n.args.forEach(coletar);
  };
  coletar(no);
  if (deps.some((d) => !(d in constantes))) return null;
  try {
    return avaliarNo(no, constantes);
  } catch {
    return null;
  }
}

/** Sugere a variável mais parecida (distância de edição pequena). */
function sugerir(nome: string, variaveis: ReadonlySet<string>): string | null {
  let melhor: string | null = null;
  let menor = Infinity;
  for (const v of variaveis) {
    const d = distancia(nome, v);
    if (d < menor) {
      menor = d;
      melhor = v;
    }
  }
  return menor <= Math.max(2, Math.floor(nome.length / 3)) ? melhor : null;
}

function distancia(a: string, b: string): number {
  const linha = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    let diagonal = linha[0];
    linha[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const acima = linha[j];
      linha[j] = Math.min(
        linha[j] + 1,
        linha[j - 1] + 1,
        diagonal + (a[i - 1] === b[j - 1] ? 0 : 1),
      );
      diagonal = acima;
    }
  }
  return linha[b.length];
}
