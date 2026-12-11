import type { Metadata } from "next";
import { Sistema } from "@/site/paginas/publicas";

export const metadata: Metadata = { title: "Sistema" };

export default function Pagina() {
  return <Sistema />;
}
