import { describe, expect, it } from "vitest";
import { verificarCriacao } from "./criacao";
import { ficha, rulesetV1 } from "./testes/apoio";

const codigos = (r: ReturnType<typeof verificarCriacao>) => r.avisos.map((a) => a.codigo);

describe("orçamento de criação", () => {
  it("parâmetros do documento: 450 de perícia, 60 de Nen, 2 de Hatsu, 0 avançadas", () => {
    const r = verificarCriacao(ficha(), rulesetV1());
    expect(r.pericias).toEqual({ total: 450, gastos: 0, restam: 450, maximo: 75 });
    expect(r.nen).toEqual({ total: 60, gastos: 0, restam: 60, maximo: 60 });
    expect(r.hatsu).toEqual({ limite: 2, criadas: 0 });
    expect(r.avancadas).toEqual({ limite: 0, liberadas: 0 });
    expect(r.habilidades_gerais.limite).toBeNull();
    expect(r.avisos).toEqual([]);
  });

  it("não desperto ganha +100 pontos de perícia e fica com 0 de Nen", () => {
    const r = verificarCriacao(ficha({ nao_desperto: true }), rulesetV1());
    expect(r.pericias.total).toBe(550);
    expect(r.nen.total).toBe(0);
  });

  it("NPC fora do padrão recebe avisos mas NUNCA é bloqueado", () => {
    const f = ficha({
      tipo: "npc",
      pericias: { luta: 70, forca: 400 },
      pericias_nen: { ren: 61, gyo: 4 },
      hatsu: [{}, {}, {}],
    });
    const r = verificarCriacao(f, rulesetV1());
    expect(codigos(r)).toEqual(
      expect.arrayContaining([
        "pericias_acima_do_orcamento",
        "pericia_acima_do_maximo",
        "nen_acima_do_orcamento",
        "nen_em_avancada",
        "tecnica_acima_do_maximo",
        "avancadas_acima_do_limite",
        "hatsu_acima_do_limite",
      ]),
    );
    expect(r.bloqueia).toBe(false);
  });

  it("fera também nunca é bloqueada", () => {
    const r = verificarCriacao(ficha({ tipo: "fera", pericias: { forca: 999 } }), rulesetV1());
    expect(r.avisos.length).toBeGreaterThan(0);
    expect(r.bloqueia).toBe(false);
  });

  it("a mesma ficha, como jogador, é bloqueada", () => {
    const r = verificarCriacao(ficha({ tipo: "jogador", pericias: { forca: 999 } }), rulesetV1());
    expect(r.bloqueia).toBe(true);
  });

  it("jogador dentro do orçamento não é bloqueado", () => {
    const f = ficha({
      tipo: "jogador",
      origem_id: "lutador_de_arena",
      pericias: { luta: 45, esquiva: 40, vigor: 50 },
      pericias_nen: { ten: 20, ren: 20, zetsu: 20 },
    });
    const r = verificarCriacao(f, rulesetV1());
    expect(r.avisos).toEqual([]);
    expect(r.bloqueia).toBe(false);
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
    // pontos órfãos continuam contando como gastos até serem resolvidos
    expect(r.pericias.gastos).toBe(10);
  });
});
