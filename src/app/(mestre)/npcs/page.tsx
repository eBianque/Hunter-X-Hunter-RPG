import type { Metadata } from "next";
import { ListaFichas } from "@/site/paginas/fichas";

export const metadata: Metadata = { title: "NPCs" };

export default function Pagina() {
  return <ListaFichas tipo="npc" />;
}
