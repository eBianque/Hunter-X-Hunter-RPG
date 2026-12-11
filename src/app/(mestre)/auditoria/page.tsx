import type { Metadata } from "next";
import { Auditoria } from "@/site/paginas/auditoria";

export const metadata: Metadata = { title: "Auditoria" };

export default function Pagina() {
  return <Auditoria />;
}
