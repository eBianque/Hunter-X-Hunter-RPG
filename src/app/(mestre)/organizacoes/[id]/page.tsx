import type { Metadata } from "next";
import { PaginaOrganizacao } from "@/site/paginas/orgs";

export const metadata: Metadata = { title: "Organização" };

export default async function Pagina({ params }: PageProps<"/organizacoes/[id]">) {
  const p = await params;
  return <PaginaOrganizacao key={p.id} id={p.id} />;
}
