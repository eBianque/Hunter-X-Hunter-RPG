/** Apoio dos testes: o ruleset v1 (extraído do documento) e fichas de exemplo. */
import geradorProvisorio from "../../../../supabase/seed/gerador-provisorio.json";
import rulesetV1Json from "../../../../supabase/seed/ruleset-v1.json";
import type { FichaParaCriacao } from "../criacao";
import { lerRuleset, type Ruleset } from "../ruleset";

/** Cópia nova e validada do ruleset v1 a cada chamada (os testes podem alterar). */
export function rulesetV1(): Ruleset {
  return lerRuleset(structuredClone(rulesetV1Json));
}

/** Ruleset v1 + a tabela PROVISÓRIA do gerador (números ainda não definidos pelo mestre). */
export function rulesetComGerador(): Ruleset {
  return lerRuleset({ ...structuredClone(rulesetV1Json), gerador: structuredClone(geradorProvisorio) });
}

export function ficha(parcial: Partial<FichaParaCriacao> = {}): FichaParaCriacao {
  return {
    tipo: "npc",
    origem_id: null,
    tipo_nen_id: null,
    nao_desperto: false,
    pericias: {},
    pericias_nen: {},
    habilidades: [],
    hatsu: [],
    ...parcial,
  };
}

/** Congela fundo, para provar que derive não altera a entrada. */
export function congelar<T>(obj: T): T {
  if (obj && typeof obj === "object") {
    Object.values(obj).forEach(congelar);
    Object.freeze(obj);
  }
  return obj;
}
