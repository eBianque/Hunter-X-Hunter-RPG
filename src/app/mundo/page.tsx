import type { Metadata } from "next";
import { Mundo } from "@/site/paginas/publicas";

export const metadata: Metadata = { title: "Mundo" };

export default function Pagina() {
  return <Mundo />;
}
