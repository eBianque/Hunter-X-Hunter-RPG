import type { Metadata } from "next";
import { ListaSessoes } from "@/site/paginas/sessoes";

export const metadata: Metadata = { title: "Sessões" };

export default function Pagina() {
  return <ListaSessoes />;
}
