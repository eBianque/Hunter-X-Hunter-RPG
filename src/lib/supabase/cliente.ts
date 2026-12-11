"use client";

import { createBrowserClient } from "@supabase/ssr";
import type { Database } from "@/lib/db/tipos";
import { lerEnvSupabase } from "./env";

/** Cliente do Supabase para Client Components (formulários). */
export function criarClienteNavegador() {
  const { url, chave } = lerEnvSupabase();
  return createBrowserClient<Database>(url, chave);
}
