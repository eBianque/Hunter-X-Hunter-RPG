import "server-only";

import type { PaginaRow, RulesetRow } from "@/lib/db/tipos";
import { criarClienteServidor } from "@/lib/supabase/server";

/**
 * O que toda página precisa e o servidor já entrega: o ruleset ativo e as
 * páginas de texto. A RLS decide o que vem (anônimo só vê as públicas; o
 * mestre vê também as dele). O resto o navegador do mestre busca depois.
 */
export async function lerDadosIniciais(): Promise<{
  rulesets: RulesetRow[];
  paginas: PaginaRow[];
  erro: string | null;
}> {
  const supabase = await criarClienteServidor();
  const [r, p] = await Promise.all([
    supabase.from("rulesets").select("*").eq("ativo", true),
    supabase.from("paginas").select("*").order("seccao").order("ordem"),
  ]);
  return {
    rulesets: r.data ?? [],
    paginas: p.data ?? [],
    erro: r.error?.message ?? p.error?.message ?? null,
  };
}
