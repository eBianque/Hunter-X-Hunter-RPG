import "server-only";

import { cache } from "react";
import { redirect } from "next/navigation";
import { criarClienteServidor } from "@/lib/supabase/server";

export type Sessao = {
  id: string;
  email: string | null;
  nome: string;
  papel: "mestre" | "jogador";
};

/**
 * Lê a sessão atual e o perfil. Deduplicada por requisição com cache() do React.
 * Devolve null se não houver ninguém logado.
 */
export const lerSessao = cache(async (): Promise<Sessao | null> => {
  const supabase = await criarClienteServidor();
  const { data } = await supabase.auth.getClaims();
  const claims = data?.claims;
  if (!claims?.sub) return null;

  const { data: perfil } = await supabase
    .from("profiles")
    .select("id, nome, papel")
    .eq("id", claims.sub)
    .maybeSingle();

  if (!perfil) return null;
  return {
    id: perfil.id,
    email: typeof claims.email === "string" ? claims.email : null,
    nome: perfil.nome,
    papel: perfil.papel,
  };
});

/**
 * Exige mestre. Usada no layout (mestre) e em toda Server Action de escrita.
 * O proxy já barra antes, mas a checagem no servidor não depende dele.
 */
export async function exigirMestre(): Promise<Sessao> {
  const sessao = await lerSessao();
  if (!sessao) redirect("/login");
  if (sessao.papel !== "mestre") redirect("/login?erro=sem-permissao");
  return sessao;
}
