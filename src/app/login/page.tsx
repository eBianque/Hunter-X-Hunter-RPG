import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { lerSessao } from "@/lib/auth";
import { destinoSeguro } from "@/lib/rotas";
import { FormularioLogin } from "./FormularioLogin";

export const metadata: Metadata = { title: "Entrar" };

const AVISOS: Record<string, string> = {
  "sem-permissao": "Essa área é só do mestre. Entre com a conta de mestre.",
};

export default async function PaginaLogin({ searchParams }: PageProps<"/login">) {
  const params = await searchParams;
  const destino = destinoSeguro(params.next);
  const erro = typeof params.erro === "string" ? params.erro : null;

  // Mestre já logado não precisa ver o formulário.
  const sessao = await lerSessao();
  if (sessao?.papel === "mestre") redirect(destino);

  return (
    <main className="mx-auto w-full max-w-sm px-4 py-16">
      <h1 className="text-2xl font-semibold tracking-tight">Área do mestre</h1>
      <p className="mt-1 text-sm text-suave">
        Sessões, fichas, gerador e editor do sistema. O mundo, a campanha e as regras são abertos.
      </p>
      <FormularioLogin destino={destino} avisoInicial={erro ? (AVISOS[erro] ?? null) : null} />
    </main>
  );
}
