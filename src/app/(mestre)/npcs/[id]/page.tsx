import type { Metadata } from "next";
import { PaginaFicha } from "@/site/paginas/fichas";

export const metadata: Metadata = { title: "NPC" };

export default async function Pagina({ params }: PageProps<"/npcs/[id]">) {
  const p = await params;
  return <PaginaFicha key={p.id} id={p.id} tipo="npc" />;
}
