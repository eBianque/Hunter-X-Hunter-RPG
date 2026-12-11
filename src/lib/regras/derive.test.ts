import { describe, expect, it } from "vitest";
import { atributo, derive, type Derivado } from "./derive";
import { congelar, ficha, rulesetV1 } from "./testes/apoio";

/** Mapa id → valor dos atributos, para comparar de uma vez. */
function atributos(d: Derivado) {
  return Object.fromEntries(d.atributos.map((a) => [a.id, a.valor]));
}

function pericia(d: Derivado, id: string) {
  const p = d.pericias.find((x) => x.id === id);
  if (!p) throw new Error(`perícia ${id} não está no resultado`);
  return p;
}

function tecnica(d: Derivado, id: string) {
  const t = d.tecnicas.find((x) => x.id === id);
  if (!t) throw new Error(`técnica ${id} não está no resultado`);
  return t;
}

describe("derive: valores conhecidos", () => {
  it("ficha zerada bate com o template da planilha (57 / 4 / 10 / 1 / 0 / 1)", () => {
    const d = derive(ficha(), rulesetV1());
    expect(atributos(d)).toEqual({ vida: 57, pe: 4, aura: 10, fluxo: 1, rd_ten: 0, bonus_dano: 1 });
  });

  it("Vigor 45, Força 40, Atletismo 35, sem Nen → Vida 80, PE 9, Aura 0, bônus 4 (fórmulas do documento)", () => {
    const d = derive(
      ficha({ nao_desperto: true, pericias: { vigor: 35, forca: 30, atletismo: 25 } }),
      rulesetV1(),
    );
    expect(pericia(d, "vigor").total).toBe(45);
    expect(pericia(d, "forca").total).toBe(40);
    expect(pericia(d, "atletismo").total).toBe(35);
    // PE = (Presença + Atletismo)/5 = (10 + 35)/5 = 9
    expect(atributos(d)).toEqual({ vida: 80, pe: 9, aura: 0, fluxo: 0, rd_ten: 0, bonus_dano: 4 });
  });

  it("mudar a fórmula no ruleset muda o resultado sem tocar na ficha (PE com Vigor dá 16)", () => {
    const f = congelar(ficha({ nao_desperto: true, pericias: { vigor: 35, forca: 30, atletismo: 25 } }));
    const r = rulesetV1();
    r.formulas.atributos.find((a) => a.id === "pe")!.expressao = "(vigor + atletismo)/5";
    expect(atributo(derive(f, r), "pe")?.valor).toBe(16);
  });

  it("Difícil e Extremo do exemplo do documento: perícia 60 → 30 e 12", () => {
    const d = derive(ficha({ pericias: { luta: 45 } }), rulesetV1());
    const luta = pericia(d, "luta");
    expect(luta.total).toBe(60);
    expect(luta.dificil.valor).toBe(30);
    expect(luta.extremo.valor).toBe(12);
  });

  it("arredonda Difícil e Extremo para baixo (Luta base 15 → 7 e 3, como na planilha)", () => {
    const luta = pericia(derive(ficha(), rulesetV1()), "luta");
    expect([luta.total, luta.dificil.valor, luta.extremo.valor]).toEqual([15, 7, 3]);
  });

  it("usuário de Nen: Intuição 30, Ren 25, Ten 40 → Aura 27, Fluxo 2, RD do Ten 2", () => {
    const d = derive(
      ficha({ pericias: { intuicao: 20 }, pericias_nen: { ren: 15, ten: 30 } }),
      rulesetV1(),
    );
    expect(tecnica(d, "ren").valor).toBe(25);
    expect(tecnica(d, "ten").valor).toBe(40);
    expect(atributos(d)).toMatchObject({ aura: 27, fluxo: 2, rd_ten: 2 });
  });

  it("Fluxo tem mínimo 1 para quem despertou (Ren 10 → 1)", () => {
    expect(atributo(derive(ficha(), rulesetV1()), "fluxo")?.valor).toBe(1);
  });
});

describe("derive: origem", () => {
  it("dá +15 nas 8 perícias da origem e em nenhuma outra", () => {
    const r = rulesetV1();
    const d = derive(ficha({ origem_id: "lutador_de_arena" }), r);
    const comBonus = d.pericias.filter((p) => p.origem > 0).map((p) => p.id);
    expect(comBonus.sort()).toEqual(
      ["luta", "esquiva", "atletismo", "presenca", "intimidacao", "percepcao", "medicina", "intuicao"].sort(),
    );
    expect(pericia(d, "luta").total).toBe(30);
    expect(pericia(d, "medicina").total).toBe(20);
    expect(d.origem?.nome).toBe("Lutador de Arena");
  });

  it("Idiomas da origem vai para Idiomas (outras); a nativa fica em 60", () => {
    const d = derive(ficha({ origem_id: "explorador" }), rulesetV1());
    expect(pericia(d, "idiomas_outras").total).toBe(16);
    expect(pericia(d, "idiomas_nativa").total).toBe(60);
  });

  it("o bônus de origem vem do ruleset", () => {
    const r = rulesetV1();
    r.criacao.bonus_origem = 10;
    expect(pericia(derive(ficha({ origem_id: "hacker" }), r), "tecnologia").total).toBe(15);
  });
});

describe("derive: Nen", () => {
  it("básicas começam em 10; avançadas ficam bloqueadas", () => {
    const d = derive(ficha(), rulesetV1());
    expect(tecnica(d, "zetsu")).toMatchObject({ liberada: true, valor: 10 });
    expect(tecnica(d, "gyo")).toMatchObject({ liberada: false, valor: null, dificil: null });
  });

  it("avançada liberada (id presente no mapa) começa em 5, mesmo com 0 pontos", () => {
    const d = derive(ficha({ pericias_nen: { gyo: 0, en: 6 } }), rulesetV1());
    expect(tecnica(d, "gyo")).toMatchObject({ liberada: true, valor: 5 });
    expect(tecnica(d, "gyo").dificil?.valor).toBe(2);
    expect(tecnica(d, "en").valor).toBe(11);
  });

  it("não desperto tem 0 em todas as técnicas, Aura 0 e Fluxo 0", () => {
    const d = derive(ficha({ nao_desperto: true, pericias: { intuicao: 50 } }), rulesetV1());
    expect(d.desperto).toBe(false);
    expect(d.tecnicas.every((t) => t.valor === 0 && !t.liberada)).toBe(true);
    expect(atributos(d)).toMatchObject({ aura: 0, fluxo: 0, rd_ten: 0 });
    expect(d.variaveis.desperto).toBe(0);
  });
});

describe("derive: o ruleset muda, a ficha não", () => {
  it("renomear uma perícia não muda nenhum valor", () => {
    const f = ficha({ pericias: { luta: 20 } });
    const r = rulesetV1();
    const antes = derive(f, r);
    r.pericias.find((p) => p.id === "luta")!.nome = "Combate corpo a corpo";
    const depois = derive(f, r);
    expect(pericia(depois, "luta").nome).toBe("Combate corpo a corpo");
    expect(pericia(depois, "luta").total).toBe(pericia(antes, "luta").total);
    expect(atributos(depois)).toEqual(atributos(antes));
  });

  it("mudar a base de uma perícia muda o total na próxima leitura", () => {
    const f = ficha({ pericias: { luta: 20 } });
    const r = rulesetV1();
    r.pericias.find((p) => p.id === "luta")!.base = 20;
    expect(pericia(derive(f, r), "luta").total).toBe(40);
  });

  it("perícia removida: pontos viram órfãos, não somem", () => {
    const f = ficha({ pericias: { cartografia: 20, luta: 5 } });
    const r = rulesetV1();
    r.pericias = r.pericias.filter((p) => p.id !== "cartografia");
    const d = derive(f, r);
    expect(d.pericias.some((p) => p.id === "cartografia")).toBe(false);
    expect(d.orfaos.pericias).toEqual([{ id: "cartografia", nome: null, pontos: 20 }]);
    expect(f.pericias.cartografia).toBe(20);
  });

  it("perícia desativada: some da ficha, pontos ficam como órfãos com o nome", () => {
    const r = rulesetV1();
    r.pericias.find((p) => p.id === "adestramento")!.ativa = false;
    const d = derive(ficha({ pericias: { adestramento: 12 } }), r);
    expect(d.pericias.some((p) => p.id === "adestramento")).toBe(false);
    expect(d.orfaos.pericias).toEqual([{ id: "adestramento", nome: "Adestramento", pontos: 12 }]);
  });

  it("origem, tipo de Nen e habilidade que não existem mais aparecem como órfãos", () => {
    const d = derive(
      ficha({ origem_id: "pirata", tipo_nen_id: "cronista", habilidades: ["voo", "rasteira"] }),
      rulesetV1(),
    );
    expect(d.orfaos).toMatchObject({ origem_id: "pirata", tipo_nen_id: "cronista", habilidades: ["voo"] });
    expect(d.habilidades.map((h) => h.id)).toEqual(["rasteira"]);
  });

  it("pontos de Nen em técnica que não existe viram órfãos", () => {
    const d = derive(ficha({ pericias_nen: { ten: 5, hatsu_extra: 3 } }), rulesetV1());
    expect(d.orfaos.pericias_nen).toEqual([{ id: "hatsu_extra", pontos: 3 }]);
  });
});

describe("derive: habilidades", () => {
  it("confere requisitos pelo total da perícia", () => {
    const d = derive(
      ficha({ pericias: { luta: 35 }, habilidades: ["golpe_de_abertura", "rasteira"] }),
      rulesetV1(),
    );
    const abertura = d.habilidades.find((h) => h.id === "golpe_de_abertura")!;
    expect(abertura.cumpre).toBe(false);
    expect(abertura.requisitos).toEqual([
      { pericia_id: "luta", nome: "Luta", minimo: 50, atual: 50, ok: true },
      { pericia_id: "percepcao", nome: "Percepção", minimo: 50, atual: 15, ok: false },
    ]);
    expect(d.habilidades.find((h) => h.id === "rasteira")!.cumpre).toBe(true);
  });

  it("uma mudança no ruleset pode fazer a ficha deixar de cumprir um requisito", () => {
    const f = ficha({ pericias: { luta: 35 }, habilidades: ["rasteira"] });
    const r = rulesetV1();
    expect(derive(f, r).habilidades[0].cumpre).toBe(true);
    r.pericias.find((p) => p.id === "luta")!.base = 10;
    expect(derive(f, r).habilidades[0].cumpre).toBe(false);
  });
});

describe("derive: robustez e pureza", () => {
  it("não altera a ficha nem o ruleset", () => {
    const f = congelar(ficha({ origem_id: "mafioso", pericias: { submundo: 30 }, pericias_nen: { gyo: 0 } }));
    const r = congelar(rulesetV1());
    expect(() => derive(f, r)).not.toThrow();
  });

  it("é determinística", () => {
    const f = ficha({ origem_id: "ladrao", pericias: { furtividade: 40 }, pericias_nen: { zetsu: 20 } });
    const r = rulesetV1();
    expect(derive(f, r)).toEqual(derive(f, r));
  });

  it("fórmula que divide por zero em tempo de cálculo vira erro só naquele atributo", () => {
    const r = rulesetV1();
    r.formulas.atributos.push({
      id: "teste",
      nome: "Teste",
      expressao: "vigor / ten",
      arredondamento: "baixo",
      se_zerar: "",
      nota: "",
    });
    const d = derive(ficha({ nao_desperto: true }), r);
    expect(atributo(d, "teste")).toMatchObject({ valor: null, erro: "divisão por zero" });
    expect(atributo(d, "vida")?.valor).toBe(57);
  });

  it("lista todas as perícias ativas do ruleset, inclusive as zeradas, agrupadas", () => {
    const r = rulesetV1();
    const d = derive(ficha(), r);
    expect(d.pericias).toHaveLength(r.pericias.length);
    expect(d.grupos.map((g) => g.nome)).toEqual(["Físicas", "Mente e Percepção", "Sociais", "Conhecimento", "Ofício"]);
    expect(d.grupos.reduce((n, g) => n + g.pericias.length, 0)).toBe(35);
  });
});
