import type { Metadata } from "next";
import { ListaFichas } from "@/site/paginas/fichas";

export const metadata: Metadata = { title: "Bestiário" };

export default function Pagina() {
  return <ListaFichas tipo="fera" />;
}
