"use client";

// Organizações, com membros ligados às fichas.
import { useEffect, useState } from "react";
import { agoraIso, apagar, gravar, novoId, useLoja } from "../loja";
import {
  AreaTexto, Botao, Campo, Confirmar, Entrada, Interruptor, Link, Painel, Selecao, StatusSalvamento, Titulo, Vazio, clonar, ir, useAutoSalvar,
} from "../ui";
import { rotaFicha } from "./fichas";

export function ListaOrganizacoes() {
  const loja = useLoja();
  const nomeFicha = (id) => loja.fichas.find((f) => f.id === id)?.nome ?? "ficha removida";
  return (
    <main className="mx-auto w-full max-w-[1480px] px-4 py-8 lg:px-8">
      <Titulo acoes={<Botao variante="primario" onClick={() => ir("org-nova")}>Nova organização</Botao>}>Organizações</Titulo>
      <div className="mt-6 grid gap-3 md:grid-cols-2">
        {loja.organizacoes.length === 0 && <Vazio titulo="Nenhuma organização ainda." />}
        {[...loja.organizacoes].sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR")).map((o) => (
          <article key={o.id} className="rounded-xl border border-borda bg-superficie p-4">
            <div className="flex items-start gap-2">
              <Link para={`org-${o.id}`} className="mr-auto text-lg font-semibold hover:text-aura">{o.nome}</Link>
              {!o.publico && <span className="rounded-full border border-borda px-2 py-0.5 text-xs text-suave">privada</span>}
            </div>
            <p className="mt-1 text-sm text-suave">{o.resumo || "Sem resumo."}</p>
            <ul className="mt-3 flex flex-wrap gap-1.5 text-sm">
              {(o.membros ?? []).map((m, i) => (
                <li key={i} className="rounded-md bg-superficie-2 px-2 py-0.5">
                  {nomeFicha(m.ficha_id)} {m.funcao && <span className="text-suave">· {m.funcao}</span>}
                </li>
              ))}
            </ul>
          </article>
        ))}
      </div>
    </main>
  );
}

export function PaginaOrganizacao({ id }) {
  const loja = useLoja();
  const nova = id === "nova";
  const daLoja = nova ? null : loja.organizacoes.find((o) => o.id === id);
  const [o, setO] = useState(() =>
    nova
      ? { id: novoId(), nome: "", resumo: "", objetivos: "", segredos: "", membros: [], publico: false, criado_em: agoraIso(), atualizado_em: agoraIso() }
      : daLoja
        ? clonar(daLoja)
        : null,
  );
  const [apagando, setApagando] = useState(false);
  const [erro, setErro] = useState(null);
  const [novoMembro, setNovoMembro] = useState("");
  const auto = useAutoSalvar((v) => gravar("organizacoes", { ...v, atualizado_em: agoraIso() }));
  useEffect(() => {
    if (!nova && daLoja && !o) setO(clonar(daLoja));
  }, [daLoja]);

  if (!o) return <main className="mx-auto max-w-3xl px-4 py-8"><Vazio titulo={loja.mestreCarregado ? "Organização não encontrada." : "Carregando…"} /></main>;

  const mudar = (parcial) => {
    const prox = { ...o, ...parcial };
    setO(prox);
    if (!nova) auto.agendar(prox);
  };
  const membros = o.membros ?? [];
  const criar = async () => {
    if (!o.nome.trim()) return setErro("Dê um nome à organização.");
    try {
      await gravar("organizacoes", o);
      ir(`org-${o.id}`);
    } catch (e) {
      setErro(`Não salvou: ${e.message}`);
    }
  };
  const disponiveis = loja.fichas.filter((f) => !membros.some((m) => m.ficha_id === f.id)).sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"));

  return (
    <main className="mx-auto w-full max-w-5xl px-4 py-6 lg:px-8">
      <div className="flex flex-wrap items-center gap-3">
        <Link para="organizacoes" className="text-sm text-suave hover:text-texto">← Organizações</Link>
        <StatusSalvamento st={nova ? { estado: "rascunho" } : auto.st} aoTentarDeNovo={auto.salvarAgora} />
        <div className="ml-auto">{nova ? <Botao variante="primario" pequeno onClick={criar}>Salvar organização</Botao> : <Botao variante="perigo" pequeno onClick={() => setApagando(true)}>Excluir</Botao>}</div>
      </div>
      {erro && <p role="alert" className="mt-2 text-sm text-erro">{erro}</p>}
      <div className="mt-5 space-y-4">
        <Campo id="org-nome" rotulo="Nome">
          <Entrada id="org-nome" valor={o.nome} aoMudar={(v) => mudar({ nome: v })} className="text-xl font-semibold" />
        </Campo>
        <Interruptor id="org-publico" marcado={o.publico} aoMudar={(v) => mudar({ publico: v })} rotulo="Pública (pode aparecer no Mundo no futuro)" />
        <Campo id="org-resumo" rotulo="Resumo">
          <AreaTexto id="org-resumo" linhas={3} valor={o.resumo} aoMudar={(v) => mudar({ resumo: v })} />
        </Campo>
        <Campo id="org-obj" rotulo="Objetivos">
          <AreaTexto id="org-obj" linhas={3} valor={o.objetivos} aoMudar={(v) => mudar({ objetivos: v })} />
        </Campo>
        <Campo id="org-seg" rotulo="Segredos" dica="Só o mestre vê.">
          <AreaTexto id="org-seg" linhas={3} valor={o.segredos} aoMudar={(v) => mudar({ segredos: v })} />
        </Campo>
        <Painel titulo="Membros">
          {membros.length === 0 && <p className="text-sm text-suave">Ninguém ainda.</p>}
          <ul className="space-y-2">
            {membros.map((m, i) => {
              const f = loja.fichas.find((x) => x.id === m.ficha_id);
              return (
                <li key={m.ficha_id} className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] items-center gap-2">
                  {f ? <Link para={rotaFicha(f)} className="truncate font-medium hover:text-aura">{f.nome}</Link> : <span className="text-erro">ficha removida</span>}
                  <label className="sr-only" htmlFor={`func-${i}`}>Função de {f?.nome}</label>
                  <input
                    id={`func-${i}`}
                    value={m.funcao ?? ""}
                    placeholder="função"
                    onChange={(e) => mudar({ membros: membros.map((x, j) => (j === i ? { ...x, funcao: e.currentTarget.value } : x)) })}
                    className="h-10 rounded-lg border border-borda bg-superficie-2 px-3 text-base outline-none focus:border-aura"
                  />
                  <Botao pequeno variante="fantasma" aria-label={`Tirar ${f?.nome ?? "membro"}`} onClick={() => mudar({ membros: membros.filter((_, j) => j !== i) })}>Tirar</Botao>
                </li>
              );
            })}
          </ul>
          <div className="mt-4 flex flex-wrap items-end gap-2">
            <Campo id="org-add" rotulo="Adicionar ficha" className="min-w-0 flex-1">
              <Selecao id="org-add" valor={novoMembro} aoMudar={setNovoMembro} vazio="Escolha uma ficha" opcoes={disponiveis.map((f) => ({ valor: f.id, rotulo: `${f.nome}${f.tipo === "fera" ? " (fera)" : ""}` }))} />
            </Campo>
            <Botao disabled={!novoMembro} onClick={() => { mudar({ membros: [...membros, { ficha_id: novoMembro, funcao: "" }] }); setNovoMembro(""); }}>Adicionar</Botao>
          </div>
        </Painel>
      </div>
      <Confirmar aberto={apagando} titulo="Excluir organização?" texto={`“${o.nome}” será apagada. As fichas dos membros continuam.`} rotulo="Excluir" perigo aoFechar={() => setApagando(false)} aoConfirmar={async () => { setApagando(false); await apagar("organizacoes", o.id); ir("organizacoes"); }} />
    </main>
  );
}
