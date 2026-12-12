/**
 * Contador de criação. Função pura.
 *
 * Conta o que a ficha gastou: pontos de perícia, pontos de Nen, técnicas
 * avançadas liberadas, Hatsu e habilidades gerais. Não existe orçamento:
 * nenhum total limita o gasto e nada impede salvar, para nenhum tipo de ficha.
 *
 * Os avisos apontam o que foge das regras (máximo por perícia ou técnica,
 * requisito de habilidade, Nen em não desperto, ids que saíram do sistema).
 * São só informativos e aparecem na auditoria.
 */
import type { FichaRow } from "@/lib/db/tipos";
import { derive, type Derivado, type FichaParaCalculo } from "./derive";
import type { Ruleset } from "./ruleset";

export type CodigoAviso =
  | "pericia_acima_do_maximo"
  | "nen_em_avancada"
  | "tecnica_acima_do_maximo"
  | "nen_em_nao_desperto"
  | "hatsu_em_nao_desperto"
  | "habilidade_sem_requisito"
  | "habilidade_inexistente"
  | "pontos_orfaos"
  | "origem_inexistente"
  | "tipo_nen_inexistente";

export type Aviso = { codigo: CodigoAviso; mensagem: string; alvo?: string };

export type FichaParaCriacao = FichaParaCalculo & Pick<FichaRow, "hatsu">;

export type ResultadoCriacao = {
  /** Pontos comprados em perícias (inclui órfãos até serem resolvidos). */
  pericias: { gastos: number };
  /** Pontos comprados em técnicas de Nen. */
  nen: { gastos: number };
  avancadas: { liberadas: number };
  hatsu: { criadas: number };
  habilidades_gerais: { escolhidas: number };
  avisos: Aviso[];
};

const soma = (m: Record<string, number>) => Object.values(m).reduce((a, b) => a + b, 0);

export function verificarCriacao(
  ficha: FichaParaCriacao,
  ruleset: Ruleset,
  derivado: Derivado = derive(ficha, ruleset),
): ResultadoCriacao {
  const c = ruleset.criacao;
  const avisos: Aviso[] = [];
  const aviso = (codigo: CodigoAviso, mensagem: string, alvo?: string) =>
    avisos.push({ codigo, mensagem, ...(alvo ? { alvo } : {}) });

  // --- perícias ---
  const gastosPericias = soma(ficha.pericias ?? {}); // inclui órfãos até serem resolvidos
  for (const p of derivado.pericias) {
    const checado = c.maximo_aplica_a === "total" ? p.total : p.comprados;
    if (checado > c.maximo_por_pericia) {
      aviso(
        "pericia_acima_do_maximo",
        `${p.nome} está em ${checado}${c.maximo_aplica_a === "comprados" ? " comprados" : ""}; o máximo é ${c.maximo_por_pericia}.`,
        p.id,
      );
    }
  }

  // --- Nen ---
  const gastosNen = soma(ficha.pericias_nen ?? {});
  const liberadas = derivado.tecnicas.filter((t) => t.categoria === "avancada" && t.liberada).length;

  if (!derivado.desperto && Object.keys(ficha.pericias_nen ?? {}).length > 0) {
    aviso("nen_em_nao_desperto", "Personagem não desperto não tem Nen, mas a ficha tem técnicas de Nen marcadas.");
  } else {
    if (c.nen_so_basicas) {
      for (const t of derivado.tecnicas) {
        if (t.categoria === "avancada" && t.comprados > 0) {
          aviso("nen_em_avancada", `${t.nome} recebeu ${t.comprados} pontos; na criação os pontos de Nen vão só nas básicas.`, t.id);
        }
      }
    }
    for (const t of derivado.tecnicas) {
      if (t.valor !== null && t.valor > c.maximo_por_tecnica) {
        aviso("tecnica_acima_do_maximo", `${t.nome} está em ${t.valor}; o máximo é ${c.maximo_por_tecnica}.`, t.id);
      }
    }
  }

  // --- Hatsu ---
  const criadas = (ficha.hatsu ?? []).length;
  if (!derivado.desperto && criadas > 0) {
    aviso("hatsu_em_nao_desperto", "Personagem não desperto não tem habilidades de Hatsu.");
  }

  // --- habilidades gerais ---
  const escolhidas = (ficha.habilidades ?? []).length;
  for (const h of derivado.habilidades) {
    if (!h.cumpre) {
      const faltam = h.requisitos.filter((q) => !q.ok).map((q) => `${q.nome} ${q.minimo} (tem ${q.atual})`);
      aviso("habilidade_sem_requisito", `${h.nome} pede ${faltam.join(" e ")}.`, h.id);
    }
  }

  // --- referências que não existem mais ---
  for (const id of derivado.orfaos.habilidades) {
    aviso("habilidade_inexistente", `A habilidade "${id}" não existe mais no sistema.`, id);
  }
  for (const o of derivado.orfaos.pericias) {
    aviso("pontos_orfaos", `${o.pontos} ponto(s) guardados em "${o.nome ?? o.id}", que não está ativa no sistema.`, o.id);
  }
  for (const o of derivado.orfaos.pericias_nen) {
    aviso("pontos_orfaos", `${o.pontos} ponto(s) de Nen guardados em "${o.id}", que não existe no sistema.`, o.id);
  }
  if (derivado.orfaos.origem_id) {
    aviso("origem_inexistente", `A origem "${derivado.orfaos.origem_id}" não existe mais no sistema.`);
  }
  if (derivado.orfaos.tipo_nen_id) {
    aviso("tipo_nen_inexistente", `O tipo de Nen "${derivado.orfaos.tipo_nen_id}" não existe mais no sistema.`);
  }

  return {
    pericias: { gastos: gastosPericias },
    nen: { gastos: gastosNen },
    avancadas: { liberadas },
    hatsu: { criadas },
    habilidades_gerais: { escolhidas },
    avisos,
  };
}
