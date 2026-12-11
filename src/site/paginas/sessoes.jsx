"use client";

// Sessões (só o mestre): preparar a próxima, registrar o que aconteceu, guardar
// detalhes e ideias para as próximas. Cada sessão é um documento; texto livre
// e listas, nada calculado.
import { useEffect, useMemo, useState } from "react";
import { agoraIso, apagar, gravar, novoId, useLoja } from "../loja";
import { AreaTexto, Botao, Confirmar, Link, Painel, Selo, StatusSalvamento, Titulo, Vazio, clonar, ir, useAutoSalvar } from "../ui";
import { Bloco } from "./folha";
import { rotaFicha } from "./fichas";

// ---------------------------------------------------------------------------
// Apoio
// ---------------------------------------------------------------------------

export function sessaoVazia(numero) {
  return {
    id: novoId(),
    numero,
    titulo: "",
    data: "",
    status: "planejada",
    preparacao: { objetivo: "", cenas: [], npcs: [], ganchos: "", notas: "" },
    registro: { resumo: "", detalhes: "", ideias: [] },
    criado_em: agoraIso(),
    atualizado_em: agoraIso(),
  };
}

/** Lê com valores padrão: sessão antiga ou incompleta não quebra a tela. */
function normalizar(s) {
  const v = sessaoVazia(s?.numero ?? 1);
  return {
    ...v,
    ...s,
    preparacao: { ...v.preparacao, ...(s?.preparacao ?? {}) },
    registro: { ...v.registro, ...(s?.registro ?? {}) },
  };
}

const dataBr = (iso) => {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso ?? "");
  return m ? `${m[3]}/${m[2]}/${m[1]}` : "";
};

const rotuloSessao = (s) => `Sessão ${s.numero}${s.titulo ? ` · ${s.titulo}` : ""}`;

function proximoNumero(sessoes) {
  return Math.max(0, ...sessoes.map((s) => Number(s.numero) || 0)) + 1;
}

async function criarSessao(sessoes) {
  const nova = sessaoVazia(proximoNumero(sessoes));
  await gravar("sessoes", nova);
  ir(`sessao-${nova.id}`);
}

/** Ideias ainda não usadas de todas as sessões (menos a excluída). */
function ideiasEmAberto(sessoes, exceto) {
  return sessoes
    .filter((s) => s.id !== exceto)
    .map(normalizar)
    .sort((a, b) => b.numero - a.numero)
    .flatMap((s) => s.registro.ideias.filter((i) => !i.usada && i.texto.trim()).map((i) => ({ ideia: i, sessao: s })));
}

function marcarIdeia(sessao, ideiaId, usada) {
  const s = normalizar(clonar(sessao));
  s.registro.ideias = s.registro.ideias.map((i) => (i.id === ideiaId ? { ...i, usada } : i));
  s.atualizado_em = agoraIso();
  return gravar("sessoes", s);
}

function ChipsDeNpc({ ids, fichas, aoTirar }) {
  const lista = ids.map((id) => fichas.find((f) => f.id === id) ?? { id, nome: "ficha apagada", ausente: true });
  if (!lista.length) return <p className="text-sm text-apagado">Nenhum NPC escolhido.</p>;
  return (
    <ul className="flex flex-wrap gap-1.5">
      {lista.map((f) => (
        <li key={f.id} className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-sm ${f.ausente ? "border-erro/40 text-erro" : "border-borda bg-superficie-2"}`}>
          {f.ausente ? f.nome : <Link para={rotaFicha(f)} className="hover:text-aura">{f.nome}</Link>}
          {!f.ausente && (
            <Link para={`mesa-${f.id}`} className="text-xs text-suave hover:text-aura" aria-label={`${f.nome} na mesa`}>mesa</Link>
          )}
          {aoTirar && (
            <button type="button" onClick={() => aoTirar(f.id)} className="ml-0.5 rounded px-1 text-suave hover:text-erro" aria-label={`Tirar ${f.nome}`}>
              ×
            </button>
          )}
        </li>
      ))}
    </ul>
  );
}

// ---------------------------------------------------------------------------
// Lista: próxima sessão, diário e ideias em aberto
// ---------------------------------------------------------------------------

export function ListaSessoes() {
  const loja = useLoja();
  const [nota, setNota] = useState("");
  const [erro, setErro] = useState(null);
  const sessoes = loja.sessoes.map(normalizar);
  const planejadas = sessoes.filter((s) => s.status !== "jogada").sort((a, b) => a.numero - b.numero);
  const jogadas = sessoes.filter((s) => s.status === "jogada").sort((a, b) => b.numero - a.numero);
  const proxima = planejadas[0];
  const ideias = ideiasEmAberto(loja.sessoes);
  const ultima = [...sessoes].sort((a, b) => b.numero - a.numero)[0];

  const novaSessao = () => criarSessao(loja.sessoes).catch((e) => setErro(`Não criou: ${e.message}`));

  const levarParaProxima = async ({ ideia, sessao }) => {
    setErro(null);
    try {
      if (!proxima) return setErro("Não há sessão planejada. Crie a próxima primeiro.");
      const alvo = normalizar(clonar(proxima));
      alvo.preparacao.cenas = [...alvo.preparacao.cenas, { id: novoId(), texto: ideia.texto, feito: false }];
      if (sessao.id === alvo.id) {
        alvo.registro.ideias = alvo.registro.ideias.map((i) => (i.id === ideia.id ? { ...i, usada: true } : i));
        await gravar("sessoes", { ...alvo, atualizado_em: agoraIso() });
      } else {
        await gravar("sessoes", { ...alvo, atualizado_em: agoraIso() });
        await marcarIdeia(sessao, ideia.id, true);
      }
    } catch (e) {
      setErro(`Não salvou: ${e.message}`);
    }
  };

  const anotar = async () => {
    const texto = nota.trim();
    if (!texto) return;
    setErro(null);
    try {
      if (!ultima) {
        const nova = sessaoVazia(1);
        nova.registro.ideias = [{ id: novoId(), texto, usada: false }];
        await gravar("sessoes", nova);
      } else {
        const s = normalizar(clonar(ultima));
        s.registro.ideias = [...s.registro.ideias, { id: novoId(), texto, usada: false }];
        await gravar("sessoes", { ...s, atualizado_em: agoraIso() });
      }
      setNota("");
    } catch (e) {
      setErro(`Não salvou: ${e.message}`);
    }
  };

  return (
    <main className="mx-auto w-full max-w-[1480px] px-4 py-8 lg:px-8">
      <Titulo
        sub={loja.mestreCarregado ? `${jogadas.length} jogada(s) · ${planejadas.length} planejada(s). Só você vê esta área.` : "Carregando sessões…"}
        acoes={<Botao variante="primario" onClick={novaSessao}>Nova sessão</Botao>}
      >
        Sessões
      </Titulo>
      {erro && <p role="alert" className="mt-3 text-sm text-erro">{erro}</p>}

      <div className="mt-6 grid gap-6 xl:grid-cols-[minmax(0,1fr)_24rem]">
        <div className="min-w-0 space-y-6">
          <Painel
            titulo={proxima ? `Próxima: ${rotuloSessao(proxima)}` : "Próxima sessão"}
            acoes={proxima && (
              <>
                {proxima.data && <Selo>{dataBr(proxima.data)}</Selo>}
                <Botao pequeno variante="primario" onClick={() => ir(`sessao-${proxima.id}`)}>Preparar</Botao>
              </>
            )}
          >
            {!proxima ? (
              <Vazio titulo="Nenhuma sessão planejada.">
                <Botao pequeno className="mt-2" onClick={novaSessao}>Planejar a próxima</Botao>
              </Vazio>
            ) : (
              <div className="grid gap-6 lg:grid-cols-2">
                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-suave">Objetivo</h3>
                  <p className="mt-1 whitespace-pre-wrap">{proxima.preparacao.objetivo || <span className="text-apagado">Ainda não escrito.</span>}</p>
                  <h3 className="mt-4 text-xs font-semibold uppercase tracking-wider text-suave">NPCs</h3>
                  <div className="mt-1">
                    <ChipsDeNpc ids={proxima.preparacao.npcs} fichas={loja.fichas} />
                  </div>
                  {proxima.preparacao.npcs.length > 1 && (
                    <Botao pequeno className="mt-2" onClick={() => ir(`mesa-${proxima.preparacao.npcs.join("--")}`)}>Abrir todos na mesa</Botao>
                  )}
                </div>
                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-suave">
                    Cenas ({proxima.preparacao.cenas.filter((c) => c.feito).length}/{proxima.preparacao.cenas.length})
                  </h3>
                  {proxima.preparacao.cenas.length ? (
                    <ol className="mt-1 space-y-1">
                      {proxima.preparacao.cenas.map((c, i) => (
                        <li key={c.id} className={`flex gap-2 text-sm ${c.feito ? "text-apagado line-through" : ""}`}>
                          <span className="w-5 flex-none text-right tabular-nums text-apagado">{i + 1}.</span>
                          <span>{c.texto}</span>
                        </li>
                      ))}
                    </ol>
                  ) : (
                    <p className="mt-1 text-sm text-apagado">Nenhuma cena planejada.</p>
                  )}
                  {proxima.preparacao.ganchos && (
                    <>
                      <h3 className="mt-4 text-xs font-semibold uppercase tracking-wider text-suave">Ganchos e pistas</h3>
                      <p className="mt-1 whitespace-pre-wrap text-sm">{proxima.preparacao.ganchos}</p>
                    </>
                  )}
                </div>
              </div>
            )}
            {planejadas.length > 1 && (
              <p className="mt-4 border-t border-borda pt-3 text-sm text-suave">
                Também planejadas:{" "}
                {planejadas.slice(1).map((s, i) => (
                  <span key={s.id}>
                    {i > 0 && " · "}
                    <Link para={`sessao-${s.id}`} className="text-texto hover:text-aura">{rotuloSessao(s)}</Link>
                  </span>
                ))}
              </p>
            )}
          </Painel>

          <section>
            <h2 className="text-lg font-semibold">Diário</h2>
            {jogadas.length === 0 ? (
              <div className="mt-3"><Vazio titulo="Nenhuma sessão jogada ainda." /></div>
            ) : (
              <ol className="mt-3 space-y-3">
                {jogadas.map((s) => {
                  const abertas = s.registro.ideias.filter((i) => !i.usada).length;
                  return (
                    <li key={s.id}>
                      <Link para={`sessao-${s.id}`} className="grid gap-x-6 gap-y-2 rounded-xl border border-borda bg-superficie p-4 transition hover:border-borda-forte lg:grid-cols-[11rem_minmax(0,1fr)]">
                        <div>
                          <p className="text-2xl font-semibold tabular-nums">Sessão {s.numero}</p>
                          <p className="text-sm text-suave">{dataBr(s.data) || "sem data"}</p>
                        </div>
                        <div className="min-w-0">
                          <p className="font-medium">{s.titulo || "Sem título"}</p>
                          <p className="mt-1 line-clamp-3 text-sm text-suave">{s.registro.resumo || "Resumo ainda não escrito."}</p>
                          <p className="mt-2 flex flex-wrap gap-1.5 text-xs">
                            {s.preparacao.npcs.length > 0 && <Selo>{s.preparacao.npcs.length} NPC(s)</Selo>}
                            {abertas > 0 && <Selo cor="aura">{abertas} ideia(s) em aberto</Selo>}
                          </p>
                        </div>
                      </Link>
                    </li>
                  );
                })}
              </ol>
            )}
          </section>
        </div>

        <aside className="space-y-4 xl:sticky xl:top-20 xl:self-start">
          <Painel titulo="Ideias em aberto" acoes={<Selo>{ideias.length}</Selo>}>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                anotar();
              }}
              className="flex gap-2"
            >
              <label htmlFor="ideia-rapida" className="sr-only">Anotar ideia</label>
              <input
                id="ideia-rapida"
                value={nota}
                onChange={(e) => setNota(e.currentTarget.value)}
                placeholder="Anotar uma ideia…"
                className="h-9 min-w-0 flex-1 rounded-lg border border-borda bg-superficie-2 px-3 text-sm outline-none focus:border-aura"
              />
              <Botao pequeno type="submit" disabled={!nota.trim()}>Anotar</Botao>
            </form>
            <p className="mt-1 text-xs text-apagado">{ultima ? `Fica guardada na sessão ${ultima.numero}.` : "Cria a sessão 1 para guardar."}</p>
            {ideias.length === 0 ? (
              <p className="mt-3 text-sm text-suave">Nenhuma ideia esperando.</p>
            ) : (
              <ul className="mt-3 space-y-2">
                {ideias.map(({ ideia, sessao }) => (
                  <li key={sessao.id + ideia.id} className="rounded-lg border border-borda bg-superficie-2/50 px-3 py-2">
                    <p className="text-sm">{ideia.texto}</p>
                    <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
                      <Link para={`sessao-${sessao.id}`} className="mr-auto text-apagado hover:text-texto">da sessão {sessao.numero}</Link>
                      {proxima && (
                        <button type="button" className="text-aura hover:underline" onClick={() => levarParaProxima({ ideia, sessao })}>
                          virar cena da {proxima.numero}
                        </button>
                      )}
                      <button type="button" className="text-suave hover:text-texto" onClick={() => marcarIdeia(sessao, ideia.id, true).catch((e) => setErro(`Não salvou: ${e.message}`))}>
                        marcar usada
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Painel>
        </aside>
      </div>
    </main>
  );
}

// ---------------------------------------------------------------------------
// Uma sessão: preparação à esquerda, o que aconteceu à direita
// ---------------------------------------------------------------------------

function ListaEditavel({ id, itens, aoMudar, marcaRotulo, campoMarca, placeholder, numerada = false }) {
  const [novo, setNovo] = useState("");
  const adicionar = () => {
    const texto = novo.trim();
    if (!texto) return;
    aoMudar([...itens, { id: novoId(), texto, [campoMarca]: false }]);
    setNovo("");
  };
  const mover = (i, delta) => {
    const j = i + delta;
    if (j < 0 || j >= itens.length) return;
    const lista = [...itens];
    [lista[i], lista[j]] = [lista[j], lista[i]];
    aoMudar(lista);
  };
  return (
    <div>
      {itens.length > 0 && (
        <ol className="space-y-1">
          {itens.map((it, i) => (
            <li key={it.id} className="group flex items-center gap-2">
              {numerada && <span className="w-5 flex-none text-right text-sm tabular-nums text-apagado">{i + 1}.</span>}
              <input
                type="checkbox"
                checked={!!it[campoMarca]}
                onChange={(e) => aoMudar(itens.map((x) => (x.id === it.id ? { ...x, [campoMarca]: e.currentTarget.checked } : x)))}
                aria-label={`${marcaRotulo}: ${it.texto}`}
                title={marcaRotulo}
                className="size-4 flex-none accent-[var(--color-aura)]"
              />
              <label htmlFor={`${id}-${it.id}`} className="sr-only">Texto do item {i + 1}</label>
              <input
                id={`${id}-${it.id}`}
                value={it.texto}
                onChange={(e) => aoMudar(itens.map((x) => (x.id === it.id ? { ...x, texto: e.currentTarget.value } : x)))}
                className={`h-9 min-w-0 flex-1 rounded-md border border-transparent bg-transparent px-2 text-sm outline-none hover:border-borda focus:border-aura focus:bg-superficie-2 ${it[campoMarca] ? "text-apagado line-through" : ""}`}
              />
              <span className="flex flex-none opacity-60 group-focus-within:opacity-100 group-hover:opacity-100">
                <button type="button" onClick={() => mover(i, -1)} disabled={i === 0} className="rounded px-1.5 text-suave hover:text-texto disabled:opacity-30" aria-label="Subir">↑</button>
                <button type="button" onClick={() => mover(i, 1)} disabled={i === itens.length - 1} className="rounded px-1.5 text-suave hover:text-texto disabled:opacity-30" aria-label="Descer">↓</button>
                <button type="button" onClick={() => aoMudar(itens.filter((x) => x.id !== it.id))} className="rounded px-1.5 text-suave hover:text-erro" aria-label="Apagar item">×</button>
              </span>
            </li>
          ))}
        </ol>
      )}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          adicionar();
        }}
        className="mt-2 flex gap-2"
      >
        <label htmlFor={`${id}-novo`} className="sr-only">{placeholder}</label>
        <input
          id={`${id}-novo`}
          value={novo}
          onChange={(e) => setNovo(e.currentTarget.value)}
          placeholder={placeholder}
          className="h-9 min-w-0 flex-1 rounded-lg border border-dashed border-borda-forte bg-transparent px-3 text-sm outline-none focus:border-aura"
        />
        <Botao pequeno type="submit" disabled={!novo.trim()}>Adicionar</Botao>
      </form>
    </div>
  );
}

function Rotulo({ htmlFor, children, dica }) {
  return (
    <div className="mb-1 flex items-baseline gap-2">
      <label htmlFor={htmlFor} className="text-sm font-medium text-suave">{children}</label>
      {dica && <span className="text-xs text-apagado">{dica}</span>}
    </div>
  );
}

export function PaginaSessao({ id }) {
  const loja = useLoja();
  const daLoja = loja.sessoes.find((s) => s.id === id);
  const [s, setS] = useState(() => (daLoja ? normalizar(clonar(daLoja)) : null));
  const [apagando, setApagando] = useState(false);
  const [npcNovo, setNpcNovo] = useState("");
  const [erro, setErro] = useState(null);
  const auto = useAutoSalvar((v) => gravar("sessoes", { ...v, atualizado_em: agoraIso() }));

  useEffect(() => {
    if (daLoja && (!s || (auto.st.estado !== "pendente" && auto.st.estado !== "salvando" && auto.st.estado !== "erro"))) {
      setS(normalizar(clonar(daLoja)));
    }
  }, [daLoja]);

  const outrasIdeias = useMemo(() => ideiasEmAberto(loja.sessoes, id), [loja.sessoes, id]);

  if (!s) {
    return (
      <main className="mx-auto max-w-6xl px-4 py-8">
        <Vazio titulo={loja.mestreCarregado ? "Sessão não encontrada." : "Carregando sessão…"}>
          <Link para="sessoes" className="text-aura underline">Voltar às sessões</Link>
        </Vazio>
      </main>
    );
  }

  const mudar = (fn) => {
    const proxima = normalizar(clonar(s));
    fn(proxima);
    setS(proxima);
    auto.agendar(proxima);
  };
  const prep = (campo, valor) => mudar((x) => { x.preparacao[campo] = valor; });
  const reg = (campo, valor) => mudar((x) => { x.registro[campo] = valor; });

  const fichasOrdenadas = [...loja.fichas].sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"));
  const disponiveis = fichasOrdenadas.filter((f) => !s.preparacao.npcs.includes(f.id));
  const temSeguinte = loja.sessoes.some((x) => x.id !== s.id && (Number(x.numero) || 0) > s.numero);

  const prepararSeguinte = async () => {
    setErro(null);
    try {
      await auto.salvarAgora();
      await criarSessao(loja.sessoes);
    } catch (e) {
      setErro(`Não criou: ${e.message}`);
    }
  };

  const usarIdeia = async ({ ideia, sessao }) => {
    setErro(null);
    mudar((x) => {
      x.preparacao.cenas = [...x.preparacao.cenas, { id: novoId(), texto: ideia.texto, feito: false }];
    });
    try {
      await marcarIdeia(sessao, ideia.id, true);
    } catch (e) {
      setErro(`A ideia virou cena, mas não foi marcada como usada: ${e.message}`);
    }
  };

  const excluir = async () => {
    setApagando(false);
    await apagar("sessoes", s.id);
    ir("sessoes");
  };

  return (
    <main className="mx-auto w-full max-w-[1480px] px-4 py-6 lg:px-8">
      <div className="sticky top-14 z-10 -mx-4 border-b border-borda bg-fundo/95 px-4 py-3 backdrop-blur lg:-mx-8 lg:px-8">
        <div className="flex flex-wrap items-center gap-3">
          <Link para="sessoes" className="text-sm text-suave hover:text-texto">← Sessões</Link>
          <span className="hidden font-semibold lg:inline">{rotuloSessao(s)}</span>
          <StatusSalvamento st={auto.st} aoTentarDeNovo={auto.salvarAgora} />
          <div className="ml-auto flex flex-wrap items-center gap-2">
            <div role="group" aria-label="Situação da sessão" className="inline-flex h-9 rounded-lg border border-borda p-0.5">
              {[
                ["planejada", "Planejada"],
                ["jogada", "Jogada"],
              ].map(([v, rot]) => (
                <button key={v} type="button" aria-pressed={s.status === v} onClick={() => mudar((x) => { x.status = v; })} className={`rounded-md px-3 text-sm ${s.status === v ? "bg-superficie-2 text-texto" : "text-suave"}`}>
                  {rot}
                </button>
              ))}
            </div>
            {s.preparacao.npcs.length > 0 && (
              <Botao pequeno onClick={() => ir(`mesa-${s.preparacao.npcs.join("--")}`)}>NPCs na mesa</Botao>
            )}
            {s.status === "jogada" && !temSeguinte && (
              <Botao pequeno variante="primario" onClick={prepararSeguinte}>Preparar a sessão {s.numero + 1}</Botao>
            )}
          </div>
        </div>
        {erro && <p role="alert" className="mt-2 text-sm text-erro">{erro}</p>}
      </div>

      <div className="mt-5 grid gap-4 sm:grid-cols-[7rem_minmax(0,1fr)_11rem]">
        <div>
          <label htmlFor="ss-numero" className="block text-sm font-medium text-suave">Sessão nº</label>
          <input id="ss-numero" type="number" min="0" value={s.numero} onChange={(e) => mudar((x) => { x.numero = Math.max(0, Math.floor(Number(e.currentTarget.value) || 0)); })} className="mt-1 h-11 w-full rounded-lg border border-borda bg-superficie-2 px-3 text-lg tabular-nums outline-none focus:border-aura" />
        </div>
        <div>
          <label htmlFor="ss-titulo" className="block text-sm font-medium text-suave">Título</label>
          <input id="ss-titulo" value={s.titulo} onChange={(e) => mudar((x) => { x.titulo = e.currentTarget.value; })} placeholder="Um nome para lembrar a sessão" className="mt-1 h-11 w-full rounded-lg border border-borda bg-superficie-2 px-3 text-lg font-semibold outline-none focus:border-aura" />
        </div>
        <div>
          <label htmlFor="ss-data" className="block text-sm font-medium text-suave">Data</label>
          <input id="ss-data" type="date" value={s.data} onChange={(e) => mudar((x) => { x.data = e.currentTarget.value; })} className="mt-1 h-11 w-full rounded-lg border border-borda bg-superficie-2 px-3 outline-none focus:border-aura" />
        </div>
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-2">
        <Bloco id="ss-prep" titulo="Preparação · antes da sessão" acoes={s.status === "planejada" && <Selo cor="aura">em preparo</Selo>}>
          <div className="space-y-5">
            <div>
              <Rotulo htmlFor="ss-objetivo">Objetivo da sessão</Rotulo>
              <AreaTexto id="ss-objetivo" linhas={2} valor={s.preparacao.objetivo} aoMudar={(v) => prep("objetivo", v)} placeholder="O que esta sessão precisa entregar." className="text-sm" />
            </div>
            <div>
              <Rotulo htmlFor="ss-cenas-novo" dica="marque o que já foi jogado">Cenas planejadas</Rotulo>
              <ListaEditavel id="ss-cenas" itens={s.preparacao.cenas} aoMudar={(v) => prep("cenas", v)} marcaRotulo="Cena jogada" campoMarca="feito" placeholder="Nova cena" numerada />
            </div>
            <div>
              <Rotulo htmlFor="ss-npc-add">NPCs desta sessão</Rotulo>
              <ChipsDeNpc ids={s.preparacao.npcs} fichas={loja.fichas} aoTirar={(fid) => prep("npcs", s.preparacao.npcs.filter((x) => x !== fid))} />
              <div className="mt-2 flex gap-2">
                <select
                  id="ss-npc-add"
                  value={npcNovo}
                  onChange={(e) => {
                    const v = e.currentTarget.value;
                    setNpcNovo("");
                    if (v) prep("npcs", [...s.preparacao.npcs, v]);
                  }}
                  className="h-9 min-w-0 flex-1 rounded-lg border border-borda bg-superficie-2 px-2 text-sm"
                >
                  <option value="">+ pôr um NPC ou fera nesta sessão</option>
                  {disponiveis.map((f) => <option key={f.id} value={f.id}>{f.nome}{f.tipo === "fera" ? " (fera)" : ""}</option>)}
                </select>
              </div>
            </div>
            <div>
              <Rotulo htmlFor="ss-ganchos">Ganchos e pistas</Rotulo>
              <AreaTexto id="ss-ganchos" linhas={3} valor={s.preparacao.ganchos} aoMudar={(v) => prep("ganchos", v)} placeholder="O que pode puxar os personagens; o que eles podem descobrir." className="text-sm" />
            </div>
            <div>
              <Rotulo htmlFor="ss-notas">Notas de preparação</Rotulo>
              <AreaTexto id="ss-notas" linhas={6} valor={s.preparacao.notas} aoMudar={(v) => prep("notas", v)} placeholder="Locais, falas, números, o que quiser ter à mão." className="text-sm" />
            </div>
            {outrasIdeias.length > 0 && (
              <details className="rounded-lg border border-borda px-3 py-2">
                <summary className="cursor-pointer py-1 text-sm font-medium">Ideias em aberto de outras sessões ({outrasIdeias.length})</summary>
                <ul className="mt-2 space-y-1.5">
                  {outrasIdeias.map((x) => (
                    <li key={x.sessao.id + x.ideia.id} className="flex items-start gap-3 text-sm">
                      <span className="mr-auto">
                        {x.ideia.texto} <span className="text-xs text-apagado">(sessão {x.sessao.numero})</span>
                      </span>
                      <button type="button" className="flex-none text-xs text-aura hover:underline" onClick={() => usarIdeia(x)}>usar como cena</button>
                    </li>
                  ))}
                </ul>
              </details>
            )}
          </div>
        </Bloco>

        <Bloco id="ss-registro" titulo="O que aconteceu · depois da sessão" acoes={s.status === "jogada" && <Selo>jogada</Selo>}>
          <div className="space-y-5">
            <div>
              <Rotulo htmlFor="ss-resumo">Resumo</Rotulo>
              <AreaTexto id="ss-resumo" linhas={8} valor={s.registro.resumo} aoMudar={(v) => reg("resumo", v)} placeholder="O que aconteceu, na ordem em que aconteceu." className="text-sm" />
            </div>
            <div>
              <Rotulo htmlFor="ss-detalhes">Detalhes</Rotulo>
              <AreaTexto id="ss-detalhes" linhas={6} valor={s.registro.detalhes} aoMudar={(v) => reg("detalhes", v)} placeholder="Nomes que surgiram, lugares, pistas reveladas, o que os jogadores ganharam ou perderam, consequências." className="text-sm" />
            </div>
            <div>
              <Rotulo htmlFor="ss-ideias-novo" dica="marque quando usar">Ideias para as próximas</Rotulo>
              <ListaEditavel id="ss-ideias" itens={s.registro.ideias} aoMudar={(v) => reg("ideias", v)} marcaRotulo="Ideia usada" campoMarca="usada" placeholder="Nova ideia" />
            </div>
          </div>
        </Bloco>
      </div>

      <div className="mt-6 flex justify-end">
        <Botao variante="perigo" onClick={() => setApagando(true)}>Excluir sessão</Botao>
      </div>
      <Confirmar
        aberto={apagando}
        titulo="Excluir sessão?"
        texto={`“${rotuloSessao(s)}” e tudo que foi anotado nela somem. Não dá para desfazer (exceto por um backup).`}
        rotulo="Excluir"
        perigo
        aoConfirmar={excluir}
        aoFechar={() => setApagando(false)}
      />
    </main>
  );
}
