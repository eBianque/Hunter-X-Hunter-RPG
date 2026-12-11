import type { Metadata } from "next";
import { Backup } from "@/site/paginas/backup";

export const metadata: Metadata = { title: "Backup" };

export default function Pagina() {
  return <Backup />;
}
