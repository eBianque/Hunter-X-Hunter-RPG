import type { Metadata } from "next";
import { PaginaFicha } from "@/site/paginas/fichas";

export const metadata: Metadata = { title: "Nova fera" };

export default function Pagina() {
  return <PaginaFicha id="novo" tipo="fera" />;
}
