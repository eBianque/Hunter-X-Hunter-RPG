import type { Metadata } from "next";
import { Gerador } from "@/site/paginas/gerador";

export const metadata: Metadata = { title: "Gerador de NPC" };

export default function Pagina() {
  return <Gerador />;
}
