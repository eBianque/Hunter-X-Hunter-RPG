import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  arred,
  arredondar,
  avaliar,
  ErroDeCalculo,
  FormulaInvalida,
  piso,
  validarFormula,
} from "./formula";

const vars = new Set(["vigor", "forca", "atletismo", "ren", "ten", "desperto", "pericia"]);

function erroDe(texto: string): string {
  const r = validarFormula(texto, vars, { zero_k: 0, dez: 10 });
  if (r.ok) throw new Error(`esperava erro em "${texto}"`);
  return r.erros.map((e) => e.mensagem).join(" | ");
}

describe("avaliador: aritmética", () => {
  it.each([
    ["2 + 3 * 4", 14],
    ["(2 + 3) * 4", 20],
    ["10 / 4", 2.5],
    ["10 - 4 - 3", 3],
    ["64 / 4 / 2", 8],
    ["-2 * 3", -6],
    ["2 - -3", 5],
    ["+5", 5],
    ["2.5 * 2", 5],
    ["((7))", 7],
  ])("%s = %d", (texto, esperado) => {
    expect(avaliar(texto, {})).toBe(esperado);
  });
});

describe("avaliador: funções", () => {
  it.each([
    ["MAX(1; 0.5)", 1],
    ["MAX(1, 3.5)", 3.5],
    ["MIN(3; 1; 2)", 1],
    ["max(1; 2)", 2],
    ["PISO(2.7)", 2],
    ["PISO(-2.5)", -3],
    ["TETO(2.1)", 3],
    ["ARRED(2.5)", 3],
    ["ARRED(2.4)", 2],
    ["ARRED(2.345; 2)", 2.35],
    ["MAX(1; PISO(25 / 10))", 2],
  ])("%s = %d", (texto, esperado) => {
    expect(avaliar(texto, {})).toBe(esperado);
  });

  it("arredonda sem cair no ruído do ponto flutuante", () => {
    expect(0.29 * 100).not.toBe(29); // o problema existe...
    expect(piso(0.29 * 100)).toBe(29); // ...e é corrigido
    expect(arred(1.005, 2)).toBe(1.01);
    expect(arredondar(80.5, "baixo")).toBe(80);
    expect(arredondar(80.5, "cima")).toBe(81);
    expect(arredondar(80.5, "proximo")).toBe(81);
    expect(arredondar(80.5, "nenhum")).toBe(80.5);
  });
});

describe("avaliador: variáveis", () => {
  it("lê variáveis pelo id", () => {
    expect(avaliar("50 + vigor/2 + forca/5", { vigor: 45, forca: 40 })).toBe(80.5);
  });

  it("ignora maiúsculas e acentos no nome da variável", () => {
    expect(avaliar("Força + VIGOR", { forca: 10, vigor: 5 })).toBe(15);
  });

  it("variável ausente é erro de cálculo, não NaN", () => {
    expect(() => avaliar("vigor + 1", {})).toThrow(ErroDeCalculo);
  });

  it("não deixa vazar nada do protótipo do objeto", () => {
    for (const nome of ["constructor", "toString", "hasOwnProperty", "valueOf"]) {
      expect(() => avaliar(`${nome} + 1`, {})).toThrow(ErroDeCalculo);
    }
  });

  it("divisão por variável que vale zero é erro de cálculo", () => {
    expect(() => avaliar("vigor / ten", { vigor: 10, ten: 0 })).toThrow("divisão por zero");
  });
});

describe("avaliador: erros de sintaxe com posição", () => {
  it.each([
    ["", "fórmula vazia"],
    ["   ", "fórmula vazia"],
    ["2 +", "terminou no meio"],
    ["(2 + 3", "faltou fechar o parêntese"],
    ["2 + 3)", 'parêntese ")" sobrando'],
    ["2 $ 3", 'caractere "$" não é permitido'],
    ["2 3", "esperava um operador"],
    ["vigor forca", "esperava um operador"],
    ["* 2", "esperava um valor"],
    ["2a + 1", "não é número nem variável"],
    ["FOO(1)", 'função "FOO" não existe'],
    ["PISO(1; 2)", "PISO recebe 1 argumento(s), recebeu 2"],
    ["MAX()", "MAX recebe pelo menos 1 argumento(s), recebeu 0"],
    ["MAX(1; 2", "faltou fechar o parêntese de MAX"],
    ["1 ; 2", "só separa argumentos"],
    ["1.2.3", 'caractere "." não é permitido'],
  ])("%j → %s", (texto, trecho) => {
    expect(erroDe(texto)).toContain(trecho);
  });

  it("informa a posição do erro", () => {
    try {
      avaliar("50 + vigor $ 2", { vigor: 1 });
      expect.unreachable();
    } catch (e) {
      expect(e).toBeInstanceOf(FormulaInvalida);
      expect((e as FormulaInvalida).posicao).toBe(11);
    }
  });
});

describe("validação antes de salvar", () => {
  it("aceita fórmula válida e lista as variáveis usadas", () => {
    const r = validarFormula("50 + Vigor/2 + forca/5", vars);
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.variaveis.sort()).toEqual(["forca", "vigor"]);
  });

  it("bloqueia variável inexistente e sugere a parecida", () => {
    expect(erroDe("vigro / 2")).toBe('variável "vigro" não existe (você quis dizer "vigor"?)');
    expect(erroDe("carisma / 2")).toBe('variável "carisma" não existe');
  });

  it("bloqueia divisão por constante zero", () => {
    expect(erroDe("vigor / 0")).toContain("divisão por uma constante que vale zero");
    expect(erroDe("vigor / (2 - 2)")).toContain("divisão por uma constante que vale zero");
    expect(erroDe("vigor / PISO(0.5)")).toContain("divisão por uma constante que vale zero");
    expect(erroDe("vigor / zero_k")).toContain("divisão por uma constante que vale zero");
  });

  it("não bloqueia divisão por variável (só vale zero às vezes)", () => {
    expect(validarFormula("vigor / ten", vars).ok).toBe(true);
    expect(validarFormula("vigor / dez", vars, { dez: 10 }).ok).toBe(false); // dez não está em vars
  });

  it("junta vários erros de uma vez", () => {
    expect(erroDe("vigro / 0 + carisma")).toBe(
      'variável "vigro" não existe (você quis dizer "vigor"?) | divisão por uma constante que vale zero | variável "carisma" não existe',
    );
  });
});

describe("segurança", () => {
  it("o avaliador não usa eval nem new Function", () => {
    const fonte = readFileSync(new URL("./formula.ts", import.meta.url), "utf8");
    const codigo = fonte.replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/.*$/gm, "");
    expect(codigo).not.toMatch(/\beval\s*\(/);
    expect(codigo).not.toMatch(/\bnew\s+Function\b/);
    expect(codigo).not.toMatch(/\bFunction\s*\(/);
  });
});
