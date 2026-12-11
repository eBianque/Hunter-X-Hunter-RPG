import type { Metadata } from "next";
import { PaginaFicha } from "@/site/paginas/fichas";

export const metadata: Metadata = { title: "Novo NPC" };

export default function Pagina() {
  return <PaginaFicha id="novo" tipo="npc" />;
}
