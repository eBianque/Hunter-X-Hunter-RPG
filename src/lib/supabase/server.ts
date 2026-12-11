import "server-only";

import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import type { Database } from "@/lib/db/tipos";
import { lerEnvSupabase } from "./env";

/**
 * Cliente do Supabase para Server Components, Server Actions e Route Handlers.
 * Crie um por requisição; nunca reaproveite entre requisições.
 * Toda consulta passa pela RLS com a sessão do usuário (chave publicável).
 */
export async function criarClienteServidor() {
  const cookieStore = await cookies();
  const { url, chave } = lerEnvSupabase();

  return createServerClient<Database>(url, chave, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesParaGravar) {
        try {
          cookiesParaGravar.forEach(({ name, value, options }) =>
            cookieStore.set(name, value, options),
          );
        } catch {
          // Chamado de um Server Component, onde cookies são só leitura.
          // Tudo bem: o proxy (src/proxy.ts) já renova a sessão a cada navegação.
        }
      },
    },
  });
}
