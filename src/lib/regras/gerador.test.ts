import { describe, expect, it } from "vitest";
import { verificarCriacao } from "./criacao";
import { derive } from "./derive";
import { gerarNpc } from "./gerador";
import { caracteristicaProibida, hatsuVazio, lerHatsu } from "./hatsu";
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

  it("no nível padrão (Ameaça 2) o NPC gerado não fere nenhuma regra (máximos, requisitos)", () => {
    const r = rulesetComGerador();
    for (let semente = 1; semente <= 30; semente++) {
      const { ficha } = gerarNpc({ ...opcoes, semente }, r);
      expect(verificarCriacao(ficha, r).avisos).toEqual([]);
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

  it("a semente de Hatsu usa característica permitida ao tipo, sem mão nem grau", () => {
    const r = rulesetComGerador();
    for (let semente = 1; semente <= 30; semente++) {
      const { ficha } = gerarNpc({ ...opcoes, tipo_nen_id: "conjurador", semente }, r);
      const h = ficha.hatsu[0] as ReturnType<typeof hatsuVazio>;
      expect(caracteristicaProibida(h, "conjurador", r)).toBe(false);
      expect(h.caracteristicas).toHaveLength(1);
      expect(h).not.toHaveProperty("mao");
      expect(h).not.toHaveProperty("grau");
      expect(h.custo_pa).toBeNull();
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

describe("Hatsu da ficha", () => {
  const r = rulesetV1();
  const h = (x: Partial<ReturnType<typeof hatsuVazio>>) => ({ ...hatsuVazio("h"), ...x });

  it("Especialização é proibida para quem não é Especialista", () => {
    expect(caracteristicaProibida(h({ caracteristicas: ["excecao"] }), "emissor", r)).toBe(true);
    expect(caracteristicaProibida(h({ caracteristicas: ["excecao"] }), "especialista", r)).toBe(false);
    expect(caracteristicaProibida(h({ caracteristicas: ["reforcar", "excecao"] }), "intensificador", r)).toBe(true);
    expect(caracteristicaProibida(h({ caracteristicas: ["reforcar", "lancar"] }), "intensificador", r)).toBe(false);
    expect(caracteristicaProibida(h({ caracteristicas: ["excecao"] }), null, r)).toBe(false);
  });

  it("lê dados antigos: ignora mão, grau e condição e guarda o resto", () => {
    const antigo = {
      id: "x", nome: "Punho", teste: "luta", caracteristicas: ["reforcar"], mao: "pressao", grau: "forte",
      condicao: "leve", custo_pa: 6, efeito: "Soco forte", fora_de_combate: "Quebra pedras", condicoes_texto: "Só com as mãos livres",
    };
    expect(lerHatsu(antigo, 0)).toEqual({
      id: "x", nome: "Punho", teste: "luta", caracteristicas: ["reforcar"], efeitos_combate: "", custo_pa: 6,
      efeito: "Soco forte", fora_de_combate: "Quebra pedras", condicoes_texto: "Só com as mãos livres",
    });
    expect(lerHatsu({ efeitos_combate: "Atordoado" }, 2)).toMatchObject({ id: "hatsu-3", efeitos_combate: "Atordoado", custo_pa: null });
  });
});
