import type { Metadata } from "next";
import { Campanha } from "@/site/paginas/publicas";

export const metadata: Metadata = { title: "Campanha" };

export default function Pagina() {
  return <Campanha />;
}
