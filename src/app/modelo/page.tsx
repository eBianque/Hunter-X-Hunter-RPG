import type { Metadata } from "next";
import { ModeloFicha } from "@/site/paginas/modelo";

export const metadata: Metadata = { title: "Modelo de ficha" };

export default function Pagina() {
  return <ModeloFicha />;
}
