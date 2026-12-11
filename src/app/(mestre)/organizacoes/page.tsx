import type { Metadata } from "next";
import { ListaOrganizacoes } from "@/site/paginas/orgs";

export const metadata: Metadata = { title: "Organizações" };

export default function Pagina() {
  return <ListaOrganizacoes />;
}
