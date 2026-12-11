/**
 * Fonte única das rotas de mestre. O proxy (src/proxy.ts) protege tudo o que
 * começa com estes prefixos, e o layout (mestre) confere de novo no servidor.
 * A RLS do banco é a terceira barreira: sem papel 'mestre', nada vem.
 */
export const ROTAS_DE_MESTRE = [
  { href: "/sessoes", rotulo: "Sessões" },
  { href: "/npcs", rotulo: "NPCs" },
  { href: "/bestiario", rotulo: "Bestiário" },
  { href: "/organizacoes", rotulo: "Organizações" },
  { href: "/mesa", rotulo: "Mesa" },
  { href: "/gerador", rotulo: "Gerador" },
  { href: "/sistema/editor", rotulo: "Editor do sistema" },
  { href: "/auditoria", rotulo: "Auditoria" },
  { href: "/backup", rotulo: "Backup" },
] as const;

export const ROTAS_PUBLICAS = [
  { href: "/mundo", rotulo: "Mundo" },
  { href: "/campanha", rotulo: "Campanha" },
  { href: "/sistema", rotulo: "Sistema" },
  { href: "/modelo", rotulo: "Modelo de ficha" },
] as const;

/** A página inicial da área do mestre, para onde o login leva por padrão. */
export const INICIO_DO_MESTRE = "/sessoes";

export function ehRotaDeMestre(caminho: string): boolean {
  return ROTAS_DE_MESTRE.some(
    ({ href }) => caminho === href || caminho.startsWith(`${href}/`),
  );
}

/**
 * Só aceita destino interno (começa com "/" e não com "//"), para o parâmetro
 * ?next= do login não virar redirecionamento aberto para outro site.
 */
export function destinoSeguro(valor: unknown): string {
  if (typeof valor !== "string") return INICIO_DO_MESTRE;
  if (!valor.startsWith("/") || valor.startsWith("//") || valor.startsWith("/\\")) {
    return INICIO_DO_MESTRE;
  }
  return valor;
}
