import type { Metadata } from "next";
import { PaginaSessao } from "@/site/paginas/sessoes";

export const metadata: Metadata = { title: "Sessão" };

export default async function Pagina({ params }: PageProps<"/sessoes/[id]">) {
  const p = await params;
  return <PaginaSessao key={p.id} id={p.id} />;
}
