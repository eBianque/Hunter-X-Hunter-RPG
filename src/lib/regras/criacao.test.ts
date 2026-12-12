import { describe, expect, it } from "vitest";
import { verificarCriacao } from "./criacao";
import { ficha, rulesetV1 } from "./testes/apoio";

const codigos = (r: ReturnType<typeof verificarCriacao>) => r.avisos.map((a) => a.codigo);

describe("contador de criação", () => {
  it("ficha vazia: tudo zerado e nenhum aviso", () => {
    const r = verificarCriacao(ficha(), rulesetV1());
    expect(r).toEqual({
      pericias: { gastos: 0 },
      nen: { gastos: 0 },
      avancadas: { liberadas: 0 },
      hatsu: { criadas: 0 },
      habilidades_gerais: { escolhidas: 0 },
      avisos: [],
    });
  });

  it("conta os pontos e as escolhas da ficha", () => {
    const r = verificarCriacao(
      ficha({
        pericias: { luta: 30, esquiva: 25 },
        pericias_nen: { ten: 10, ren: 5 },
        habilidades: ["sequencia_fechada"],
        hatsu: [{}],
      }),
      rulesetV1(),
    );
    expect(r.pericias.gastos).toBe(55);
    expect(r.nen.gastos).toBe(15);
    expect(r.hatsu.criadas).toBe(1);
    expect(r.habilidades_gerais.escolhidas).toBe(1);
  });

  it("não há orçamento: gastar além dos números de criação não gera aviso, nem em ficha de jogador", () => {
    // 10 perícias de base 10 com 50 comprados = 500 pontos (o documento fala em 450),
    // cada uma com total 60, abaixo do máximo de 75.
    const pericias = Object.fromEntries(
      ["forca", "agilidade", "vigor", "atletismo", "esquiva", "armas_brancas", "arremesso", "furtividade", "vontade", "intuicao"].map(
        (id) => [id, 50],
      ),
    );
    for (const tipo of ["npc", "fera", "jogador"] as const) {
      const r = verificarCriacao(
        ficha({ tipo, pericias, pericias_nen: { ten: 30, ren: 30, zetsu: 30 }, hatsu: [{}, {}, {}] }),
        rulesetV1(),
      );
      expect(r.pericias.gastos).toBe(500);
      expect(r.nen.gastos).toBe(90);
      expect(r.hatsu.criadas).toBe(3);
      expect(r.avisos).toEqual([]);
      expect(r).not.toHaveProperty("bloqueia");
    }
  });

  it("o máximo de 75 vale para o total (base + origem + comprados)", () => {
    // Luta: 15 base + 15 origem + 45 = 75 (ok); + 46 = 76 (acima)
    const ok = verificarCriacao(ficha({ origem_id: "lutador_de_arena", pericias: { luta: 45 } }), rulesetV1());
    expect(codigos(ok)).not.toContain("pericia_acima_do_maximo");
    const acima = verificarCriacao(ficha({ origem_id: "lutador_de_arena", pericias: { luta: 46 } }), rulesetV1());
    expect(acima.avisos).toContainEqual({
      codigo: "pericia_acima_do_maximo",
      mensagem: "Luta está em 76; o máximo é 75.",
      alvo: "luta",
    });
  });

  it("dá para trocar no ruleset para o máximo valer só nos comprados", () => {
    const r = rulesetV1();
    r.criacao.maximo_aplica_a = "comprados";
    const res = verificarCriacao(ficha({ origem_id: "lutador_de_arena", pericias: { luta: 60 } }), r);
    expect(codigos(res)).not.toContain("pericia_acima_do_maximo");
  });

  it("máximo por técnica de Nen é 60 no valor final", () => {
    const ok = verificarCriacao(ficha({ pericias_nen: { ren: 50 } }), rulesetV1());
    expect(codigos(ok)).not.toContain("tecnica_acima_do_maximo");
    const acima = verificarCriacao(ficha({ pericias_nen: { ren: 51 } }), rulesetV1());
    expect(codigos(acima)).toContain("tecnica_acima_do_maximo");
  });

  it("pontos em técnica avançada recebem aviso (pontos de Nen só nas básicas)", () => {
    const r = verificarCriacao(ficha({ pericias_nen: { gyo: 4 } }), rulesetV1());
    expect(codigos(r)).toContain("nen_em_avancada");
  });

  it("não desperto com Nen ou Hatsu na ficha recebe aviso", () => {
    const r = verificarCriacao(ficha({ nao_desperto: true, pericias_nen: { ten: 5 }, hatsu: [{}] }), rulesetV1());
    expect(codigos(r)).toEqual(expect.arrayContaining(["nen_em_nao_desperto", "hatsu_em_nao_desperto"]));
  });

  it("habilidade sem requisito, habilidade inexistente e pontos órfãos aparecem", () => {
    const rs = rulesetV1();
    rs.pericias = rs.pericias.filter((p) => p.id !== "cartografia");
    const r = verificarCriacao(
      ficha({ habilidades: ["sequencia_fechada", "teleporte"], pericias: { cartografia: 10 } }),
      rs,
    );
    expect(r.avisos).toEqual(
      expect.arrayContaining([
        { codigo: "habilidade_sem_requisito", mensagem: "Sequência fechada pede Luta 60 (tem 15).", alvo: "sequencia_fechada" },
        { codigo: "habilidade_inexistente", mensagem: 'A habilidade "teleporte" não existe mais no sistema.', alvo: "teleporte" },
        { codigo: "pontos_orfaos", mensagem: '10 ponto(s) guardados em "cartografia", que não está ativa no sistema.', alvo: "cartografia" },
      ]),
    );
    // pontos órfãos continuam no contador até serem resolvidos
    expect(r.pericias.gastos).toBe(10);
  });
});
