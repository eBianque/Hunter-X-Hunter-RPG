import { describe, expect, it } from "vitest";
import rulesetV1Json from "../../../supabase/seed/ruleset-v1.json";
import { validarRuleset } from "./ruleset";
import { rulesetV1 } from "./testes/apoio";

function erros(dados: unknown): string[] {
  const r = validarRuleset(dados);
  return r.ok ? [] : r.erros.map((e) => `${e.caminho}: ${e.mensagem}`);
}

describe("ruleset v1 (extraído do documento)", () => {
  it("é válido", () => {
    expect(erros(rulesetV1Json)).toEqual([]);
  });

  it("tem o que o documento tem", () => {
    const r = rulesetV1();
    expect(r.pericias).toHaveLength(35);
    expect(r.grupos_pericia).toHaveLength(5);
    expect(r.pericias_nen.map((t) => t.nome)).toEqual(["Ten", "Zetsu", "Ren", "Gyo", "In", "En", "Shu", "Ko", "Ken", "Ryu"]);
    expect(r.origens).toHaveLength(8);
    expect(r.origens.every((o) => o.pericias.length === 8)).toBe(true);
    expect(r.tipos_nen).toHaveLength(6);
    expect(r.estados).toHaveLength(13);
    expect(r.condicoes_cena).toHaveLength(8);
    expect(r.habilidades).toHaveLength(43);
    expect(r.hatsu.caracteristicas).toHaveLength(11);
    expect(r.hatsu.graus.map((g) => [g.nome, g.custo_pa])).toEqual([
      ["Menor", 2],
      ["Moderado", 4],
      ["Forte", 8],
      ["Extremo", 15],
    ]);
    expect(r.criacao).toMatchObject({
      pontos_pericia: 450,
      maximo_por_pericia: 75,
      bonus_origem: 15,
      pontos_nen: 60,
      maximo_por_tecnica: 60,
      tecnicas_avancadas: 0,
      habilidades_hatsu: 2,
      nao_desperto_bonus_pericia: 100,
    });
  });

  it("copia o texto do documento sem alterar", () => {
    const r = rulesetV1();
    expect(r.habilidades.find((h) => h.id === "sombra")?.efeito).toBe(
      "Seguir alguém em multidão ou escuridão não pede teste. Só não conta se o alvo procurar por você de propósito. Caso queria, pode usar essa habilidade repetidamente em uma mesma cena dentro das condições da habilidade.",
    );
    expect(r.estados.find((e) => e.id === "atordoado")?.como_sai).toBe(
      "Sozinho, no fim da troca seguinte (acumula até 3 em uma única rodada)",
    );
  });
});

describe("validação do ruleset", () => {
  it("recusa chave desconhecida (erro de digitação)", () => {
    const r = structuredClone(rulesetV1Json) as Record<string, unknown>;
    r.periciass = [];
    expect(erros(r).join("\n")).toContain("periciass");
  });

  it("recusa id repetido", () => {
    const r = rulesetV1();
    r.pericias.push({ ...r.pericias[0] });
    expect(erros(r)).toContain('pericias: id repetido: "forca"');
  });

  it("recusa id fora do padrão (com acento ou maiúscula)", () => {
    const r = rulesetV1();
    r.pericias[0].id = "Força";
    expect(erros(r).join("\n")).toContain("id deve ser minúsculo");
  });

  it("recusa origem que aponta para perícia que não existe", () => {
    const r = rulesetV1();
    r.origens[0].pericias[0] = "karate";
    expect(erros(r)).toContain('origens.0.pericias.0: perícia "karate" não existe');
  });

  it("recusa requisito de habilidade com perícia que não existe", () => {
    const r = rulesetV1();
    r.habilidades[0].requisitos[0].pericia_id = "karate";
    expect(erros(r)).toContain('habilidades.0.requisitos.0: perícia "karate" não existe');
  });

  it("recusa fórmula com variável inexistente ou divisão por zero", () => {
    const r = rulesetV1();
    r.formulas.atributos[0].expressao = "50 + vigro/2";
    r.formulas.dificil.expressao = "pericia/0";
    const e = erros(r);
    expect(e).toContain('formulas.atributos.0.expressao: Vida (PV): variável "vigro" não existe (você quis dizer "vigor"?)');
    expect(e).toContain("formulas.dificil.expressao: dificil: divisão por uma constante que vale zero");
  });

  it("fórmula de atributo não enxerga perícia desativada", () => {
    const r = rulesetV1();
    r.pericias.find((p) => p.id === "presenca")!.ativa = false;
    expect(erros(r).join("\n")).toContain('variável "presenca" não existe');
  });

  it("recusa nome reservado e colisão entre perícia e técnica", () => {
    const r = rulesetV1();
    r.constantes = { desperto: 1, ren: 3 };
    const e = erros(r).join("\n");
    expect(e).toContain('"desperto" é um nome reservado');
    expect(e).toContain('"ren" é usado por mais de uma perícia, técnica ou constante');
  });
});
