import { exigirMestre } from "@/lib/auth";

/**
 * Tudo dentro de (mestre) exige papel 'mestre'. O proxy já barra antes; esta
 * checagem no servidor existe para não depender só dele. O menu do mestre fica
 * na Casca (src/site/Casca.jsx).
 */
export default async function LayoutMestre({ children }: LayoutProps<"/">) {
  await exigirMestre();
  return children;
}
