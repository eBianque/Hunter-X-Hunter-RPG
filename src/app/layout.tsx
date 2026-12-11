import type { Metadata, Viewport } from "next";
import { lerSessao } from "@/lib/auth";
import { lerDadosIniciais } from "@/lib/dados";
import { Casca } from "@/site/Casca";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "Hunter x Hunter RPG",
    template: "%s · Hunter x Hunter RPG",
  },
  description: "O mundo, a campanha e as regras do RPG de Hunter x Hunter.",
};

export const viewport: Viewport = {
  themeColor: "#0b0d11",
  colorScheme: "dark",
};

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const [sessao, dados] = await Promise.all([lerSessao(), lerDadosIniciais()]);

  return (
    <html lang="pt-BR" className="h-full antialiased">
      <body className="flex min-h-full flex-col">
        {dados.erro && (
          <p role="alert" className="bg-erro-fundo px-4 py-2 text-center text-sm text-erro">
            Não foi possível ler o banco agora ({dados.erro}). Tente recarregar.
          </p>
        )}
        <Casca sessao={sessao} rulesets={dados.rulesets} paginas={dados.paginas}>
          {children}
        </Casca>
      </body>
    </html>
  );
}
