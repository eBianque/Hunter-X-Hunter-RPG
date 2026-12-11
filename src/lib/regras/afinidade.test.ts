import { describe, expect, it } from "vitest";
import { afinidade, tabelaDeAfinidade } from "./afinidade";
import { rulesetV1 } from "./testes/apoio";

describe("afinidade pelo hexágono", () => {
  it("reproduz exatamente a tabela da aba Tabelas da planilha", () => {
    // Colunas: Intensificação, Transmutação, Conjuração, Especialização, Manipulação, Emissão
    const planilha: Record<string, number[]> = {
      intensificador: [100, 80, 60, 0, 60, 80],
      transmutador: [80, 100, 80, 0, 40, 60],
      conjurador: [60, 80, 100, 0, 60, 40],
      especialista: [40, 60, 80, 100, 80, 60],
      manipulador: [60, 40, 60, 0, 100, 80],
      emissor: [80, 60, 40, 0, 80, 100],
    };
    const ordem = ["intensificacao", "transmutacao", "conjuracao", "especializacao", "manipulacao", "emissao"];
    const t = tabelaDeAfinidade(rulesetV1());
    for (const [tipo, valores] of Object.entries(planilha)) {
      expect(ordem.map((c) => t[tipo][c])).toEqual(valores);
    }
  });

  it("tipo ou categoria inexistente devolve null", () => {
    const r = rulesetV1();
    expect(afinidade(r, "cronista", "emissao")).toBeNull();
    expect(afinidade(r, "emissor", "tempo")).toBeNull();
  });

  it("os percentuais vêm do ruleset", () => {
    const r = rulesetV1();
    r.afinidade.por_distancia = [100, 90, 70, 50];
    expect(afinidade(r, "intensificador", "transmutacao")).toBe(90);
    expect(afinidade(r, "intensificador", "manipulacao")).toBe(70);
  });
});
