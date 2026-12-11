import type { Metadata } from "next";
import { Mesa } from "@/site/paginas/fichas";

export const metadata: Metadata = { title: "Mesa" };

export default async function Pagina({ params }: PageProps<"/mesa/[ids]">) {
  const p = await params;
  return <Mesa key={p.ids} ids={decodeURIComponent(p.ids).split("--").filter(Boolean)} />;
}
