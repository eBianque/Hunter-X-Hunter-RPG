import type { Metadata } from "next";
import { PaginaOrganizacao } from "@/site/paginas/orgs";

export const metadata: Metadata = { title: "Nova organização" };

export default function Pagina() {
  return <PaginaOrganizacao id="nova" />;
}
