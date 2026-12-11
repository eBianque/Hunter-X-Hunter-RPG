"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { destinoSeguro } from "@/lib/rotas";
import { criarClienteServidor } from "@/lib/supabase/server";

export type EstadoLogin = { erro: string | null; email: string };

export async function entrar(
  _anterior: EstadoLogin,
  formData: FormData,
): Promise<EstadoLogin> {
  const email = String(formData.get("email") ?? "").trim();
  const senha = String(formData.get("senha") ?? "");
  const destino = destinoSeguro(formData.get("next"));

  if (!email || !senha) {
    return { erro: "Preencha e-mail e senha.", email };
  }

  const supabase = await criarClienteServidor();
  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password: senha,
  });

  if (error || !data.user) {
    const credenciaisErradas = error?.code === "invalid_credentials";
    return {
      erro: credenciaisErradas
        ? "E-mail ou senha incorretos."
        : `Não foi possível entrar agora (${error?.message ?? "erro desconhecido"}).`,
      email,
    };
  }

  // Só o mestre usa a área logada por enquanto. Conta de jogador não fica logada.
  const { data: perfil } = await supabase
    .from("profiles")
    .select("papel")
    .eq("id", data.user.id)
    .maybeSingle();

  if (perfil?.papel !== "mestre") {
    await supabase.auth.signOut();
    return { erro: "Esta conta não tem papel de mestre.", email };
  }

  // A moldura do site (menu do mestre, dados) é lida no layout raiz.
  revalidatePath("/", "layout");
  redirect(destino);
}

export async function sair() {
  const supabase = await criarClienteServidor();
  await supabase.auth.signOut();
  revalidatePath("/", "layout");
  redirect("/");
}
