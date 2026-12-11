import { describe, expect, it } from "vitest";
import { verificarCriacao } from "./criacao";
import { derive } from "./derive";
import { gerarNpc } from "./gerador";
import { custoSugerido, hatsuVazio } from "./hatsu";
import { rulesetComGerador, rulesetV1 } from "./testes/apoio";

const opcoes = { origem_id: null, nivel_id: "ameaca_2", desperto: true, tipo_nen_id: null, foco_id: "luta", semente: 42 };

describe("gerador", () => {
  it("é reproduzível: mesma semente, mesmo NPC", () => {
    const r = rulesetComGerador();
    expect(gerarNpc(opcoes, r)).toEqual(gerarNpc(opcoes, r));
    expect(gerarNpc({ ...opcoes, semente: 43 }, r)).not.toEqual(gerarNpc(opcoes, r));
  });

  it("gasta o orçamento do nível sem passar do máximo por perícia", () => {
    const r = rulesetComGerador();
    for (let semente = 1; semente <= 30; semente++) {
      const { ficha } = gerarNpc({ ...opcoes, semente }, r);
      const d = derive(ficha, r);
      const gastos = Object.values(ficha.pericias).reduce((a, b) => a + b, 0);
      expect(gastos).toBe(450);
      expect(Math.max(...d.pericias.map((p) => p.total))).toBeLessThanOrEqual(75);
      expect(Object.values(ficha.pericias_nen).reduce((a, b) => a + b, 0)).toBe(60);
    }
  });

  it("no nível padrão (Ameaça 2) o NPC cabe na criação do documento", () => {
    const r = rulesetComGerador();
    for (let semente = 1; semente <= 30; semente++) {
      const { ficha } = gerarNpc({ ...opcoes, semente }, r);
      const avisos = verificarCriacao(ficha, r).avisos.filter((a) => a.codigo !== "habilidades_acima_do_limite");
      expect(avisos).toEqual([]);
    }
  });

  it("escolhe de 1 a 3 habilidades cujo requisito o resultado cumpre", () => {
    const r = rulesetComGerador();
    for (let semente = 1; semente <= 30; semente++) {
      const { ficha, avisos } = gerarNpc({ ...opcoes, semente }, r);
      const d = derive(ficha, r);
      if (avisos.length === 0) expect(ficha.habilidades.length).toBeGreaterThanOrEqual(1);
      expect(ficha.habilidades.length).toBeLessThanOrEqual(3);
      expect(d.habilidades.every((h) => h.cumpre)).toBe(true);
    }
  });

  it("não desperto: sem Nen, sem Hatsu, com +100 de perícia", () => {
    const r = rulesetComGerador();
    const { ficha } = gerarNpc({ ...opcoes, desperto: false }, r);
    expect(ficha.nao_desperto).toBe(true);
    expect(ficha.tipo_nen_id).toBeNull();
    expect(ficha.pericias_nen).toEqual({});
    expect(ficha.hatsu).toEqual([]);
    expect(Object.values(ficha.pericias).reduce((a, b) => a + b, 0)).toBe(550);
  });

  it("a semente de Hatsu usa característica permitida ao tipo e a mão natural", () => {
    const r = rulesetComGerador();
    for (let semente = 1; semente <= 30; semente++) {
      const { ficha } = gerarNpc({ ...opcoes, tipo_nen_id: "conjurador", semente }, r);
      const h = ficha.hatsu[0] as ReturnType<typeof hatsuVazio>;
      expect(h.mao).toBe("trama");
      const c = custoSugerido(h, "conjurador", r);
      expect(c.proibida).toBe(false);
      expect(c.acima_do_teto).toBe(false);
      expect(c.custo).toBeGreaterThanOrEqual(1);
    }
  });

  it("respeita origem e tipo de Nen escolhidos", () => {
    const { ficha } = gerarNpc({ ...opcoes, origem_id: "hacker", tipo_nen_id: "emissor" }, rulesetComGerador());
    expect(ficha.origem_id).toBe("hacker");
    expect(ficha.tipo_nen_id).toBe("emissor");
  });

  it("sem tabela de gerador no ruleset, avisa em vez de inventar", () => {
    expect(() => gerarNpc(opcoes, rulesetV1())).toThrow("não tem tabela de gerador");
  });
});

describe("custo sugerido do Hatsu (tabela do documento)", () => {
  const r = rulesetV1();
  const h = (x: Partial<ReturnType<typeof hatsuVazio>>) => ({ ...hatsuVazio("h"), ...x });

  it("próprio tipo: só o grau", () => {
    expect(custoSugerido(h({ caracteristicas: ["reforcar"], grau: "forte" }), "intensificador", r)).toMatchObject({
      custo: 8, acrescimo: 0, afinidade: 100, acima_do_teto: false,
    });
  });

  it("vizinho: +1 PA e teto Forte; condição reduz", () => {
    const c = custoSugerido(h({ caracteristicas: ["lancar"], grau: "moderado", condicao: "leve" }), "intensificador", r);
    expect(c).toMatchObject({ custo: 4, acrescimo: 1, reducao: 1, afinidade: 80 });
    expect(custoSugerido(h({ caracteristicas: ["lancar"], grau: "extremo" }), "intensificador", r).acima_do_teto).toBe(true);
  });

  it("várias características: vale a de menor afinidade", () => {
    const c = custoSugerido(h({ caracteristicas: ["reforcar", "controlar"], grau: "menor" }), "intensificador", r);
    expect(c).toMatchObject({ afinidade: 60, acrescimo: 2, custo: 4 });
  });

  it("Especialização é proibida para quem não é Especialista", () => {
    expect(custoSugerido(h({ caracteristicas: ["excecao"], grau: "menor" }), "emissor", r)).toMatchObject({ proibida: true, custo: null });
    expect(custoSugerido(h({ caracteristicas: ["excecao"], grau: "menor" }), "especialista", r).custo).toBe(2);
  });

  it("nunca abaixo do mínimo de 1 PA", () => {
    expect(custoSugerido(h({ caracteristicas: ["reforcar"], grau: "menor", condicao: "severa" }), "intensificador", r).custo).toBe(1);
  });
});
