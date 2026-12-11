/**
 * Checagem do orçamento de criação. Função pura.
 *
 * Sempre calcula tudo, mas SÓ BLOQUEIA quando a ficha é de jogador.
 * Para NPC e fera é informativa: mostra o gasto e avisa o que está fora do
 * padrão, nunca impede salvar. NPC não precisa fechar orçamento.
 */
import type { FichaRow } from "@/lib/db/tipos";
import { derive, type Derivado, type FichaParaCalculo } from "./derive";
import type { Ruleset } from "./ruleset";

export type CodigoAviso =
  | "pericias_acima_do_orcamento"
  | "pericia_acima_do_maximo"
  | "nen_acima_do_orcamento"
  | "nen_em_avancada"
  | "tecnica_acima_do_maximo"
  | "avancadas_acima_do_limite"
  | "nen_em_nao_desperto"
  | "hatsu_acima_do_limite"
  | "hatsu_em_nao_desperto"
  | "habilidades_acima_do_limite"
  | "habilidade_sem_requisito"
  | "habilidade_inexistente"
  | "pontos_orfaos"
  | "origem_inexistente"
  | "tipo_nen_inexistente";

export type Aviso = { codigo: CodigoAviso; mensagem: string; alvo?: string };

export type FichaParaCriacao = FichaParaCalculo & Pick<FichaRow, "hatsu">;

export type ResultadoCriacao = {
  pericias: { total: number; gastos: number; restam: number; maximo: number };
  nen: { total: number; gastos: number; restam: number; maximo: number };
  avancadas: { limite: number; liberadas: number };
  hatsu: { limite: number; criadas: number };
  habilidades_gerais: { limite: number | null; escolhidas: number };
  avisos: Aviso[];
  /** true só para ficha de jogador com algum aviso. */
  bloqueia: boolean;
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
  const totalPericias = c.pontos_pericia + (derivado.desperto ? 0 : c.nao_desperto_bonus_pericia);
  const gastosPericias = soma(ficha.pericias ?? {}); // inclui órfãos até serem resolvidos
  if (gastosPericias > totalPericias) {
    aviso(
      "pericias_acima_do_orcamento",
      `Gastou ${gastosPericias} de ${totalPericias} pontos de perícia (${gastosPericias - totalPericias} a mais).`,
    );
  }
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
  const totalNen = derivado.desperto ? c.pontos_nen : 0;
  const gastosNen = soma(ficha.pericias_nen ?? {});
  const liberadas = derivado.tecnicas.filter((t) => t.categoria === "avancada" && t.liberada).length;

  if (!derivado.desperto && Object.keys(ficha.pericias_nen ?? {}).length > 0) {
    aviso("nen_em_nao_desperto", "Personagem não desperto não tem Nen, mas a ficha tem técnicas de Nen marcadas.");
  } else {
    if (gastosNen > totalNen) {
      aviso("nen_acima_do_orcamento", `Gastou ${gastosNen} de ${totalNen} pontos de Nen (${gastosNen - totalNen} a mais).`);
    }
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
    if (liberadas > c.tecnicas_avancadas) {
      aviso("avancadas_acima_do_limite", `${liberadas} técnica(s) avançada(s) liberada(s); o limite é ${c.tecnicas_avancadas}.`);
    }
  }

  // --- Hatsu ---
  const criadas = (ficha.hatsu ?? []).length;
  if (!derivado.desperto && criadas > 0) {
    aviso("hatsu_em_nao_desperto", "Personagem não desperto não tem habilidades de Hatsu.");
  } else if (criadas > c.habilidades_hatsu) {
    aviso("hatsu_acima_do_limite", `${criadas} habilidades de Hatsu; o limite é ${c.habilidades_hatsu}.`);
  }

  // --- habilidades gerais ---
  const escolhidas = (ficha.habilidades ?? []).length;
  if (c.habilidades_gerais !== null && escolhidas > c.habilidades_gerais) {
    aviso("habilidades_acima_do_limite", `${escolhidas} habilidades gerais; o limite é ${c.habilidades_gerais}.`);
  }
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
    pericias: {
      total: totalPericias,
      gastos: gastosPericias,
      restam: totalPericias - gastosPericias,
      maximo: c.maximo_por_pericia,
    },
    nen: { total: totalNen, gastos: gastosNen, restam: totalNen - gastosNen, maximo: c.maximo_por_tecnica },
    avancadas: { limite: c.tecnicas_avancadas, liberadas },
    hatsu: { limite: c.habilidades_hatsu, criadas },
    habilidades_gerais: { limite: c.habilidades_gerais, escolhidas },
    avisos,
    bloqueia: ficha.tipo === "jogador" && avisos.length > 0,
  };
}
