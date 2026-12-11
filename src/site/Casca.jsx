"use client";

// Moldura do site: barra do topo com as páginas públicas e, na área do mestre,
// o menu lateral (no celular vira uma faixa). Também liga a loja de dados com o
// que o servidor já leu e só mostra as telas depois de montar no navegador.
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { sair } from "@/app/login/actions";
import { definirSessao, iniciarLoja, useLoja } from "./loja";
import { Link, RegistrarRoteador } from "./ui";

const PUBLICAS = [
  ["mundo", "Mundo"],
  ["campanha", "Campanha"],
  ["sistema", "Sistema"],
  ["modelo", "Modelo de ficha"],
];

const MENU_MESTRE = [
  ["Campanha", [
    ["sessoes", "Sessões"],
    ["npcs", "NPCs"],
    ["bestiario", "Bestiário"],
    ["organizacoes", "Organizações"],
  ]],
  ["Ferramentas", [["gerador", "Gerador de NPC"]]],
  ["Sistema", [
    ["editor", "Editor do sistema"],
    ["auditoria", "Auditoria"],
    ["backup", "Backup"],
  ]],
];
const TODAS_MESTRE = MENU_MESTRE.flatMap(([, itens]) => itens);

/** Em qual item do menu do mestre está o caminho (null fora da área do mestre). */
function secaoDoCaminho(p) {
  if (p === "/sistema/editor" || p.startsWith("/sistema/editor/")) return "editor";
  if (p.startsWith("/mesa")) return "npcs";
  const primeiro = p.split("/")[1] ?? "";
  return TODAS_MESTRE.some(([id]) => id === primeiro) ? primeiro : null;
}

/** "/" leva à busca da página, como em muitos sites de computador. */
function useAtalhoDeBusca() {
  useEffect(() => {
    const f = (e) => {
      if (e.key !== "/" || e.ctrlKey || e.metaKey || e.altKey) return;
      const alvo = e.target;
      const digitando =
        alvo instanceof HTMLElement &&
        (alvo.isContentEditable ||
          /^(TEXTAREA|SELECT)$/.test(alvo.tagName) ||
          (alvo.tagName === "INPUT" && !/^(checkbox|radio|button|submit|reset)$/.test(alvo.type)));
      if (digitando) return;
      const busca = document.querySelector("main input[type=search]");
      if (busca) {
        e.preventDefault();
        busca.focus();
        busca.select();
      }
    };
    window.addEventListener("keydown", f);
    return () => window.removeEventListener("keydown", f);
  }, []);
}

function BotaoSair({ className, children }) {
  return (
    <form action={sair}>
      <button type="submit" className={className}>{children}</button>
    </form>
  );
}

function MenuLateral({ secao, sessao }) {
  return (
    <aside className="hidden w-60 flex-none border-r border-borda bg-superficie/60 lg:block">
      <div className="sticky top-14 flex h-[calc(100vh-3.5rem)] flex-col overflow-y-auto px-3 py-5">
        <p className="px-3 text-xs font-medium uppercase tracking-wider text-apagado">Área do mestre</p>
        <nav aria-label="Área do mestre" className="mt-3 space-y-5 text-sm">
          {MENU_MESTRE.map(([grupo, itens]) => (
            <div key={grupo}>
              <p className="px-3 pb-1 text-xs text-apagado">{grupo}</p>
              <ul className="space-y-0.5">
                {itens.map(([id, rotulo]) => (
                  <li key={id}>
                    <Link
                      para={id}
                      aria-current={secao === id ? "page" : undefined}
                      className={`flex items-center gap-2 rounded-md px-3 py-2 hover:bg-superficie-2 hover:text-texto ${secao === id ? "bg-superficie-2 font-medium text-texto" : "text-suave"}`}
                    >
                      <span aria-hidden className={`size-1.5 rounded-full ${secao === id ? "bg-aura" : "bg-transparent"}`} />
                      {rotulo}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>
        <div className="mt-auto space-y-2 border-t border-borda px-3 pt-4 text-xs text-apagado">
          <p className="truncate">Entrou como {sessao?.nome || sessao?.email}</p>
          <p>
            Atalho: <kbd className="rounded border border-borda px-1 text-suave">/</kbd> vai para a busca da página.
          </p>
          <BotaoSair className="w-full rounded-md border border-borda px-3 py-2 text-sm text-suave hover:text-texto">
            Sair da área do mestre
          </BotaoSair>
        </div>
      </div>
    </aside>
  );
}

function MenuMestreCelular({ secao }) {
  return (
    <div className="border-b border-borda bg-superficie lg:hidden">
      <div className="flex items-center gap-2 px-4">
        <nav aria-label="Área do mestre" className="-mx-1 flex flex-1 gap-1 overflow-x-auto py-2 text-sm">
          {TODAS_MESTRE.map(([id, rotulo]) => (
            <Link
              key={id}
              para={id}
              className={`whitespace-nowrap rounded-md px-3 py-2 hover:bg-superficie-2 hover:text-texto ${secao === id ? "bg-superficie-2 text-texto" : "text-suave"}`}
            >
              {rotulo}
            </Link>
          ))}
        </nav>
        <BotaoSair className="rounded-md border border-borda px-3 py-1.5 text-sm text-suave hover:text-texto">Sair</BotaoSair>
      </div>
    </div>
  );
}

export function Casca({ sessao, rulesets, paginas, children }) {
  const caminhoAtual = usePathname() ?? "/";
  const [montado, setMontado] = useState(false);
  const loja = useLoja();
  useAtalhoDeBusca();

  useEffect(() => {
    iniciarLoja({ sessao, rulesets, paginas });
    setMontado(true);
    // Só na primeira montagem: depois disso a loja é a dona dos dados.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (montado) definirSessao(sessao);
  }, [montado, sessao]);

  const mestre = sessao?.papel === "mestre";
  const secao = secaoDoCaminho(caminhoAtual);
  const naAreaDoMestre = mestre && !!secao;
  const atual = caminhoAtual.split("/")[1] ?? "";

  return (
    <div className="flex min-h-full flex-1 flex-col">
      <RegistrarRoteador />
      <header className="sticky top-0 z-30 border-b border-borda bg-fundo/90 backdrop-blur">
        <div className="flex h-14 items-center gap-3 px-4 lg:px-6">
          <Link para="inicio" className="flex flex-none items-center gap-2 font-semibold tracking-tight">
            <span aria-hidden className="inline-block size-2.5 rounded-full bg-aura shadow-[0_0_12px_var(--color-aura)]" />
            HxH <span className="font-normal text-suave">RPG</span>
          </Link>
          <nav aria-label="Principal" className="ml-auto flex items-center gap-1 overflow-x-auto text-sm lg:ml-8">
            {PUBLICAS.map(([id, rotulo]) => (
              <Link
                key={id}
                para={id}
                aria-current={atual === id && secao === null ? "page" : undefined}
                className={`whitespace-nowrap rounded-md px-3 py-2 hover:text-texto ${atual === id && secao === null ? "bg-superficie text-texto" : "text-suave"}`}
              >
                {rotulo}
              </Link>
            ))}
          </nav>
          <Link
            para={mestre ? "sessoes" : "login"}
            className={`ml-1 flex-none whitespace-nowrap rounded-md border px-3 py-1.5 text-sm lg:ml-auto ${naAreaDoMestre ? "border-aura/50 bg-aura-fundo text-aura" : "border-borda text-suave hover:text-texto"}`}
          >
            {mestre ? "Área do mestre" : "Mestre"}
          </Link>
        </div>
      </header>
      {montado && loja.aviso && (
        <p role="status" className="border-b border-pendente/30 bg-pendente/10 px-4 py-2 text-center text-sm text-pendente">
          {loja.aviso}
        </p>
      )}
      <div className="flex flex-1">
        {naAreaDoMestre && <MenuLateral secao={secao} sessao={sessao} />}
        <div className="flex min-w-0 flex-1 flex-col">
          {naAreaDoMestre && <MenuMestreCelular secao={secao} />}
          <div className="flex flex-1 flex-col">
            {montado ? (
              children
            ) : (
              <main className="mx-auto w-full max-w-6xl px-4 py-16 text-center text-suave" aria-busy="true">
                Carregando…
              </main>
            )}
          </div>
          <footer className="border-t border-borda px-4 py-4 text-center text-xs text-apagado">
            Hunter x Hunter RPG · o mundo e as regras da campanha
          </footer>
        </div>
      </div>
    </div>
  );
}
