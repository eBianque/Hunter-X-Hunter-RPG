import type { Metadata } from "next";
import { Mesa } from "@/site/paginas/fichas";

export const metadata: Metadata = { title: "Mesa" };

export default async function Pagina({ params }: PageProps<"/bestiario/[id]/mesa">) {
  const p = await params;
  return <Mesa key={p.id} ids={[p.id]} />;
}
