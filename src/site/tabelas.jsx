"use client";

// Tabelas do /sistema geradas do ruleset ativo. Mudou o ruleset, muda a página.
import { TabelaSimples } from "./md";

const nomeDe = (lista, id) => lista.find((x) => x.id === id)?.nome ?? id;

/** Fórmula escrita com os nomes das perícias no lugar dos ids. */
export function formulaLegivel(expressao, r) {
  const nomes = new Map([...r.pericias.map((p) => [p.id, p.nome]), ...r.pericias_nen.map((t) => [t.id, t.nome])]);
  return expressao.replace(/[\p{L}_][\p{L}\p{N}_]*/gu, (id) => nomes.get(id) ?? id).replace(/\*/g, "×");
}

const DEFINICOES = {
  pericias: (r) => ({
    cabecalho: ["Grupo", "Perícias (base)"],
    linhas: r.grupos_pericia.map((g) => [
      g.nome,
      r.pericias.filter((p) => p.ativa && p.grupo_id === g.id).map((p) => `${p.nome} (${p.base})`).join(" · "),
    ]),
  }),
  origens: (r) => ({
    cabecalho: ["Origem", "Perícias de origem"],
    linhas: r.origens.map((o) => [o.nome, o.pericias.map((id) => nomeDe(r.pericias, id)).join(", ")]),
  }),
  atributos: (r) => ({
    cabecalho: ["Recurso", "Fórmula", "Se zerar"],
    linhas: r.formulas.atributos.map((f) => [
      f.nome,
      formulaLegivel(f.expressao, r) + (f.nota ? ` — ${f.nota}` : ""),
      f.se_zerar,
    ]),
  }),
  janken: (r) => ({
    cabecalho: ["Abordagem", "O que é", "Vence"],
    linhas: r.janken.abordagens.map((a) => [`**${a.nome}**`, a.descricao, nomeDe(r.janken.abordagens, a.vence)]),
  }),
  tipos_nen: (r) => ({
    cabecalho: ["Tipo", "Mão natural", "Estilo (ativa ao escolher a mão, vença ou perca)"],
    linhas: r.tipos_nen.map((t) => [t.nome, nomeDe(r.janken.abordagens, t.mao_natural), `${t.estilo.nome}: ${t.estilo.efeito}`]),
  }),
  condicoes_cena: (r) => ({
    cabecalho: ["Condição", "O que muda", "Quando alguém falha"],
    linhas: r.condicoes_cena.map((c) => [c.nome, c.o_que_muda, c.quando_falha]),
  }),
  estados: (r) => ({
    cabecalho: ["Estado", "O que é", "Em regra", "Como sai"],
    linhas: r.estados.map((e) => [e.nome, e.o_que_e, e.em_regra, e.como_sai]),
  }),
  hatsu_caracteristicas: (r) => ({
    cabecalho: ["Tipo", "Características", "O que fazem"],
    linhas: r.categorias_nen
      .map((cat) => {
        const cs = r.hatsu.caracteristicas.filter((c) => c.categoria_id === cat.id);
        if (!cs.length) return null;
        return [
          cat.nome,
          cs.map((c) => c.nome).join(", "),
          cs.length === 1 ? cs[0].descricao : cs.map((c) => `**${c.nome}:** ${c.descricao}`).join(" "),
        ];
      })
      .filter(Boolean),
  }),
  hatsu_afinidade: (r) => {
    const graus = r.hatsu.graus;
    return {
      cabecalho: ["Afinidade da característica", "Acréscimo em PA", "Grau máximo da habilidade"],
      linhas: r.hatsu.afinidade_custo.map((l) => [
        `${l.afinidade}%`,
        !l.permitido ? "não pode" : l.acrescimo_pa ? `+${l.acrescimo_pa}` : "—",
        !l.permitido
          ? "—"
          : l.grau_maximo === null
            ? "qualquer"
            : `${l.grau_maximo === graus[0]?.id ? "só" : "até"} ${nomeDe(graus, l.grau_maximo)}`,
      ]),
    };
  },
  hatsu_graus: (r) => ({
    cabecalho: ["Grau", "Exemplos", "Custo base"],
    linhas: r.hatsu.graus.map((g) => [g.nome, g.exemplos, `${g.custo_pa} PA`]),
  }),
  hatsu_condicoes: (r) => ({
    cabecalho: ["Condição", "Redução"],
    linhas: r.hatsu.condicoes.map((c) => [`${c.nome} (${c.exemplos})`, `−${c.reducao_pa} PA`]),
  }),
  habilidades: (r) => {
    const nomes = new Map([...r.pericias.map((p) => [p.id, p.nome]), ...r.pericias_nen.map((t) => [t.id, t.nome])]);
    return {
      cabecalho: ["Habilidade", "Categoria", "Requisito", "Custo", "Efeito"],
      linhas: r.habilidades.map((h) => [
        h.nome,
        h.categoria,
        h.requisitos.map((q) => `${nomes.get(q.pericia_id) ?? q.pericia_id} ${q.minimo}`).join(" e "),
        h.custo,
        h.efeito,
      ]),
    };
  },
  criacao: (r) => {
    const c = r.criacao;
    return {
      cabecalho: ["O que", "Quanto"],
      linhas: [
        ["Pontos de perícia", String(c.pontos_pericia)],
        ["Máximo por perícia", String(c.maximo_por_pericia)],
        ["Pontos de Nen", `${c.pontos_nen}${c.nen_so_basicas ? ", só nas básicas" : ""}`],
        ["Máximo por técnica de Nen", String(c.maximo_por_tecnica)],
        ["Técnicas avançadas", c.tecnicas_avancadas === 0 ? "nenhuma liberada" : String(c.tecnicas_avancadas)],
        ["Habilidades de Hatsu", String(c.habilidades_hatsu)],
      ],
    };
  },
};

export function dadosDaTabela(nome, r) {
  const def = DEFINICOES[nome];
  return def && r ? def(r) : null;
}

/** Texto de uma tabela, para a busca na página. */
export function textoDaTabela(nome, r) {
  const d = dadosDaTabela(nome, r);
  return d ? [d.cabecalho, ...d.linhas].flat().join(" ") : "";
}

export function TabelaRuleset({ nome, ruleset, realce }) {
  const d = dadosDaTabela(nome, ruleset);
  if (!d) {
    return (
      <p className="my-4 rounded-lg border border-pendente/40 px-3 py-2 text-sm text-pendente">
        Tabela “{nome}” não existe no ruleset ativo.
      </p>
    );
  }
  return <TabelaSimples cabecalho={d.cabecalho} linhas={d.linhas} realce={realce} larga={d.cabecalho.length <= 2} />;
}
