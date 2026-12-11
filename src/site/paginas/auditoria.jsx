"use client";

// Auditoria: pontos órfãos (com ações em lote), fichas fora do padrão e
// habilidades cujo requisito a ficha não cumpre mais.
import { useMemo, useState } from "react";
import { verificarCriacao } from "@/lib/regras/criacao";
import { derive } from "@/lib/regras/derive";
import { agoraIso, gravar, rulesetAtivo, useLoja } from "../loja";
import { Botao, Confirmar, Link, Painel, Selecao, Titulo, Vazio, clonar } from "../ui";
import { rotaFicha } from "./fichas";

function Lista({ itens, vazio }) {
  return itens.length === 0 ? (
    <p className="text-sm text-suave">{vazio}</p>
  ) : (
    <ul className="space-y-1 text-sm">
      {itens.map(({ f, a }, i) => (
        <li key={i} className="flex flex-wrap gap-x-2">
          <Link para={rotaFicha(f)} className="font-medium hover:text-aura">{f.nome}</Link>
          <span className="text-suave">{f.tipo === "jogador" ? "(bloqueia)" : ""} {a.mensagem}</span>
        </li>
      ))}
    </ul>
  );
}

export function Auditoria() {
  const loja = useLoja();
  const { ruleset: r } = rulesetAtivo();
  const [marcados, setMarcados] = useState(new Set());
  const [destino, setDestino] = useState("");
  const [acao, setAcao] = useState(null);
  const [resultado, setResultado] = useState(null);

  const dados = useMemo(() => {
    if (!r) return null;
    const orfaos = [];
    const maximo = [];
    const orcamento = [];
    const requisitos = [];
    for (const f of loja.fichas) {
      const d = derive(f, r);
      const c = verificarCriacao(f, r, d);
      for (const o of d.orfaos.pericias) orfaos.push({ chave: `${f.id}|${o.id}`, f, id: o.id, nome: o.nome, pontos: o.pontos, nen: false });
      for (const o of d.orfaos.pericias_nen) orfaos.push({ chave: `${f.id}|nen:${o.id}`, f, id: o.id, nome: null, pontos: o.pontos, nen: true });
      for (const a of c.avisos) {
        if (a.codigo === "pericia_acima_do_maximo" || a.codigo === "tecnica_acima_do_maximo") maximo.push({ f, a });
        if (a.codigo === "pericias_acima_do_orcamento" || a.codigo === "nen_acima_do_orcamento") orcamento.push({ f, a });
        if (a.codigo === "habilidade_sem_requisito" || a.codigo === "habilidade_inexistente") requisitos.push({ f, a });
      }
    }
    return { orfaos, maximo, orcamento, requisitos };
  }, [loja.fichas, r]);

  if (!r || !dados) return <main className="mx-auto max-w-6xl px-4 py-8"><Vazio titulo="O ruleset ativo tem erros." /></main>;

  const selecionados = dados.orfaos.filter((o) => marcados.has(o.chave));
  const alternar = (chave) => {
    const s = new Set(marcados);
    s.has(chave) ? s.delete(chave) : s.add(chave);
    setMarcados(s);
  };

  const executar = async () => {
    const tipo = acao;
    setAcao(null);
    const porFicha = new Map();
    for (const o of selecionados) {
      if (!porFicha.has(o.f.id)) porFicha.set(o.f.id, { f: clonar(o.f), itens: [] });
      porFicha.get(o.f.id).itens.push(o);
    }
    let ok = 0;
    const falhas = [];
    for (const { f, itens } of porFicha.values()) {
      for (const o of itens) {
        const mapa = o.nen ? f.pericias_nen : f.pericias;
        const pontos = mapa[o.id] ?? 0;
        delete mapa[o.id];
        if (tipo === "remapear" && destino && !o.nen) f.pericias[destino] = (f.pericias[destino] ?? 0) + pontos;
      }
      try {
        await gravar("fichas", { ...f, atualizado_em: agoraIso() });
        ok += itens.length;
      } catch (e) {
        falhas.push(`${f.nome}: ${e.message}`);
      }
    }
    setMarcados(new Set());
    setResultado(falhas.length ? { erro: true, texto: `${ok} resolvido(s); falhou em ${falhas.join("; ")}` } : { erro: false, texto: `${ok} item(ns) resolvido(s) e salvo(s).` });
  };

  const destinoNome = r.pericias.find((p) => p.id === destino)?.nome;
  const textos = {
    devolver: `Os pontos de ${selecionados.length} item(ns) saem das perícias órfãs e voltam a ficar livres no orçamento das fichas.`,
    apagar: `Os pontos de ${selecionados.length} item(ns) serão descartados.`,
    remapear: `Os pontos de ${selecionados.length} item(ns) serão somados em ${destinoNome ?? "?"} e saem das perícias órfãs.`,
  };

  return (
    <main className="mx-auto w-full max-w-[1480px] px-4 py-8 lg:px-8">
      <Titulo sub="O que ficou fora do sistema depois de alguma mudança. Para NPC e fera é só informativo.">Auditoria</Titulo>
      {resultado && (
        <p role="status" className={`mt-3 rounded-lg px-3 py-2 text-sm ${resultado.erro ? "bg-erro-fundo text-erro" : "bg-salvo/10 text-salvo"}`}>{resultado.texto}</p>
      )}
      <div className="mt-6 space-y-5">
        <Painel titulo={`Pontos órfãos (${dados.orfaos.length})`}>
          {dados.orfaos.length === 0 ? (
            <p className="text-sm text-suave">Nenhum ponto órfão.</p>
          ) : (
            <>
              <div className="tabela-rolagem">
                <table className="tabela densa">
                  <thead>
                    <tr>
                      <th>
                        <label className="sr-only" htmlFor="orf-todos">Marcar todos</label>
                        <input id="orf-todos" type="checkbox" className="size-5 accent-[var(--color-aura)]" checked={marcados.size === dados.orfaos.length} onChange={(e) => setMarcados(e.currentTarget.checked ? new Set(dados.orfaos.map((o) => o.chave)) : new Set())} />
                      </th>
                      <th>Ficha</th>
                      <th>Perícia órfã</th>
                      <th className="num">Pontos</th>
                    </tr>
                  </thead>
                  <tbody>
                    {dados.orfaos.map((o) => (
                      <tr key={o.chave}>
                        <td>
                          <label className="sr-only" htmlFor={`orf-${o.chave}`}>Marcar {o.f.nome}</label>
                          <input id={`orf-${o.chave}`} type="checkbox" className="size-5 accent-[var(--color-aura)]" checked={marcados.has(o.chave)} onChange={() => alternar(o.chave)} />
                        </td>
                        <td><Link para={rotaFicha(o.f)} className="hover:text-aura">{o.f.nome}</Link></td>
                        <td>{o.nome ?? o.id}{o.nen ? " (Nen)" : ""} <span className="text-apagado">{o.nome ? "desativada" : "removida"}</span></td>
                        <td className="num">{o.pontos}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="mt-3 flex flex-wrap items-end gap-2">
                <Botao pequeno disabled={!selecionados.length} onClick={() => setAcao("devolver")}>Devolver ao orçamento</Botao>
                <Botao pequeno variante="perigo" disabled={!selecionados.length} onClick={() => setAcao("apagar")}>Apagar</Botao>
                <div className="flex items-end gap-2">
                  <Selecao id="orf-destino" aria-label="Remapear para" valor={destino} aoMudar={setDestino} vazio="Remapear para…" opcoes={r.pericias.filter((p) => p.ativa).map((p) => ({ valor: p.id, rotulo: p.nome }))} className="h-9" />
                  <Botao pequeno disabled={!selecionados.length || !destino || selecionados.some((o) => o.nen)} onClick={() => setAcao("remapear")}>Remapear</Botao>
                </div>
              </div>
            </>
          )}
        </Painel>
        <Painel titulo={`Acima do máximo (${dados.maximo.length})`}>
          <Lista itens={dados.maximo} vazio="Nenhuma ficha acima do máximo por perícia ou técnica." />
        </Painel>
        <Painel titulo={`Acima do orçamento (${dados.orcamento.length})`}>
          <Lista itens={dados.orcamento} vazio="Nenhuma ficha acima do orçamento." />
        </Painel>
        <Painel titulo={`Habilidade sem requisito (${dados.requisitos.length})`}>
          <Lista itens={dados.requisitos} vazio="Todas as habilidades escolhidas têm o requisito cumprido." />
        </Painel>
      </div>
      <Confirmar aberto={!!acao} titulo="Confirmar ação em lote" texto={textos[acao] ?? ""} rotulo="Confirmar" perigo={acao === "apagar"} aoConfirmar={executar} aoFechar={() => setAcao(null)} />
    </main>
  );
}
