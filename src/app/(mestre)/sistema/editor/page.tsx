import type { Metadata } from "next";
import { EditorSistema } from "@/site/paginas/editor";

export const metadata: Metadata = { title: "Editor do sistema" };

export default function Pagina() {
  return <EditorSistema />;
}
