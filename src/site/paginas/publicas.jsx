"use client";

// Páginas públicas (sem login): capa, mundo, sistema. E o login do mestre.
import { useMemo, useState } from "react";
import { afinidade } from "@/lib/regras/afinidade";
import { agoraIso, docRulesetAtivo, ehMestre, estado, gravar, novoId, rulesetAtivo, useLoja } from "../loja";
import { blocos, Inline, Markdown, semAcento, slugTexto } from "../md";
import { textoDaTabela } from "../tabelas";
import {
  AreaTexto, Botao, Campo, Entrada, Interruptor, Link, Modal, Painel, StatusSalvamento, Titulo, Vazio, ir, useAutoSalvar,
} from "../ui";

// ---------------------------------------------------------------------------
// Hexágono do Nen (a figura da capa)
// ---------------------------------------------------------------------------

export function Hexagono({ r, tipoId: controlado, aoEscolher, compacto = false }) {
  const [interno, setInterno] = useState("intensificador");
  const livre = controlado === undefined && !aoEscolher;
  const tipoId = livre ? interno : controlado;
  const setTipoId = (id) => (livre ? setInterno(id) : aoEscolher?.(id));
  const cats = r.categorias_nen;
  const C = 210;
  const R = 130;
  const pos = cats.map((_, i) => {
    const a = ((-90 + (360 / cats.length) * i) * Math.PI) / 180;
    return [C + R * Math.cos(a), C + R * Math.sin(a)];
  });
  const tipo = r.tipos_nen.find((t) => t.id === tipoId);
  const tipoDaCategoria = (catId) => r.tipos_nen.find((t) => t.categoria_id === catId);
  const estilo = (af) =>
    af === null
      ? { fill: "var(--color-superficie-2)", stroke: "var(--color-borda-forte)", sw: 1.2, dash: "" }
      : af === 100
      ? { fill: "var(--color-aura-fundo)", stroke: "var(--color-aura)", sw: 2.5, dash: "" }
      : af >= 80
        ? { fill: "var(--color-superficie-2)", stroke: "color-mix(in srgb, var(--color-aura) 70%, transparent)", sw: 1.5, dash: "" }
        : af >= 60
          ? { fill: "var(--color-superficie-2)", stroke: "var(--color-suave)", sw: 1.2, dash: "" }
          : af > 0
            ? { fill: "var(--color-superficie)", stroke: "var(--color-apagado)", sw: 1.2, dash: "" }
            : { fill: "var(--color-superficie)", stroke: "var(--color-erro)", sw: 1.2, dash: "4 4" };
  const mao = tipo && r.janken.abordagens.find((a) => a.id === tipo.mao_natural)?.nome;

  return (
    <figure className={compacto ? "" : "rounded-2xl border border-borda bg-superficie p-3 sm:p-4"}>
      <svg viewBox="0 0 420 420" role="img" aria-label={tipo ? `Hexágono de afinidade do Nen, visto a partir de ${tipo.nome}` : "Hexágono de afinidade do Nen"} className={`mx-auto block w-full ${compacto ? "max-w-[300px]" : "max-w-[460px]"}`}>
        <defs>
          <radialGradient id="brilho" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stop-color="var(--color-aura)" stop-opacity="0.22" />
            <stop offset="100%" stop-color="var(--color-aura)" stop-opacity="0" />
          </radialGradient>
        </defs>
        <circle cx={C} cy={C} r="120" fill="url(#brilho)" className="hex-pulso" />
        <polygon points={pos.map((p) => p.join(",")).join(" ")} fill="none" stroke="var(--color-borda-forte)" strokeWidth="1.5" />
        {pos.map((p, i) => (
          <line key={i} x1={C} y1={C} x2={p[0]} y2={p[1]} stroke="var(--color-borda)" strokeWidth="1" />
        ))}
        <text x={C} y={C - 6} textAnchor="middle" fill="var(--color-texto)" fontSize="20" fontWeight="600">
          {tipo?.nome ?? "Nen"}
        </text>
        {mao && (
          <text x={C} y={C + 18} textAnchor="middle" fill="var(--color-suave)" fontSize="14">
            mão natural: {mao}
          </text>
        )}
        {cats.map((c, i) => {
          const af = tipo ? (afinidade(r, tipo.id, c.id) ?? 0) : null;
          const e = estilo(af);
          const dono = tipoDaCategoria(c.id);
          return (
            <g key={c.id} className={livre || aoEscolher ? "cursor-pointer" : ""} onClick={() => dono && setTipoId(dono.id)}>
              <rect x={pos[i][0] - 64} y={pos[i][1] - 26} width="128" height="52" rx="12" fill={e.fill} stroke={e.stroke} strokeWidth={e.sw} strokeDasharray={e.dash} />
              <text x={pos[i][0]} y={pos[i][1] - 4} textAnchor="middle" fill="var(--color-texto)" fontSize="14" fontWeight="600">
                {c.nome}
              </text>
              <text x={pos[i][0]} y={pos[i][1] + 15} textAnchor="middle" fill={af === 0 ? "var(--color-erro)" : af === 100 ? "var(--color-aura)" : "var(--color-suave)"} fontSize="13">
                {af === null ? (dono?.nome ?? "") : `${af}%`}
              </text>
            </g>
          );
        })}
      </svg>
      {!compacto && <figcaption className="mt-2 flex flex-wrap justify-center gap-1.5">
        {r.tipos_nen.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTipoId(t.id)}
            aria-pressed={t.id === tipoId}
            className={`min-h-9 rounded-full border px-3 text-sm ${t.id === tipoId ? "border-aura bg-aura-fundo text-aura" : "border-borda text-suave hover:text-texto"}`}
          >
            {t.nome}
          </button>
        ))}
      </figcaption>}
    </figure>
  );
}

/** Os dois primeiros parágrafos da primeira página do Mundo (sem títulos). */
function resumoDoMundo(corpo) {
  return corpo
    .split("\n\n")
    .map((b) => b.trim())
    .filter((b) => b && !b.startsWith("#") && !b.startsWith("-") && !b.startsWith("|"))
    .slice(0, 2)
    .join("\n\n");
}

const CARTOES_DA_CAPA = [
  ["mundo", "Mundo", "O que é um Hunter, o Nen e onde o perigo mora."],
  ["campanha", "Campanha", "A história que a mesa está jogando."],
  ["sistema", "Sistema", null],
  ["modelo", "Modelo de ficha", "A ficha completa, com os cálculos ao vivo, para ver como tudo se organiza."],
];

export function Capa() {
  const loja = useLoja();
  const { ruleset } = rulesetAtivo();
  const visivel = (p) => p.publico || ehMestre();
  const mundo = loja.paginas.filter((p) => p.seccao === "mundo" && visivel(p)).sort((a, b) => a.ordem - b.ordem);
  const campanha = loja.paginas.filter((p) => p.seccao === "campanha" && visivel(p) && p.corpo.trim());
  return (
    <main className="mx-auto w-full max-w-[1400px] px-4 py-8 sm:py-12 lg:px-8">
      <div className="capa-grid">
        <div className="area-t min-w-0">
          <h1 className="text-[clamp(2rem,4.2vw,3.25rem)] leading-[1.05] font-semibold tracking-tight [text-wrap:balance]">
            O mundo e as regras da campanha de Hunter x Hunter
          </h1>
          {mundo[0] ? (
            <div className="mt-5 max-w-prose text-suave">
              <Markdown texto={resumoDoMundo(mundo[0].corpo)} ruleset={ruleset} prefixo="capa" />
              <Link para="mundo" className="text-sm text-aura hover:underline">Continuar lendo sobre o mundo →</Link>
            </div>
          ) : (
            <p className="mt-5 max-w-prose text-suave">
              Rolagem d100, perícias, Nen, Janken, estados e habilidades, tudo em um lugar. O resumo do mundo aparece aqui quando o mestre escrever a primeira página de Mundo.
            </p>
          )}
        </div>
        <div className="area-c grid content-start gap-3 sm:grid-cols-2">
          {CARTOES_DA_CAPA.map(([id, titulo, texto]) => (
            <Link key={id} para={id} className="rounded-xl border border-borda bg-superficie p-5 transition hover:border-borda-forte">
              <h2 className="font-semibold">{titulo}</h2>
              <p className="mt-1 text-sm text-suave">
                {id === "sistema"
                  ? ruleset
                    ? `${ruleset.pericias.filter((p) => p.ativa).length} perícias, ${ruleset.pericias_nen.length} técnicas de Nen, ${ruleset.habilidades.length} habilidades.`
                    : "As regras completas."
                  : id === "campanha" && !campanha.length
                    ? "Em breve: o mestre ainda está escrevendo."
                    : texto}
              </p>
            </Link>
          ))}
        </div>
        {ruleset && <div className="area-h"><Hexagono r={ruleset} /></div>}
      </div>
    </main>
  );
}

// ---------------------------------------------------------------------------
// Edição de página (só mestre)
// ---------------------------------------------------------------------------

function EditorPagina({ pagina, seccao, aoFechar }) {
  const nova = !pagina;
  const [p, setP] = useState(
    () =>
      pagina ?? {
        id: novoId(),
        slug: "",
        titulo: "",
        corpo: "",
        seccao,
        ordem: Math.max(0, ...estado.paginas.filter((x) => x.seccao === seccao).map((x) => x.ordem)) + 1,
        publico: seccao !== "campanha",
        criado_em: agoraIso(),
        atualizado_em: agoraIso(),
      },
  );
  const [ver, setVer] = useState(false);
  const [erro, setErro] = useState(null);
  const auto = useAutoSalvar((v) => gravar("paginas", { ...v, atualizado_em: agoraIso() }));
  const { ruleset } = rulesetAtivo();

  const mudar = (campo, valor) => {
    const proximo = { ...p, [campo]: valor };
    if (campo === "titulo" && nova) proximo.slug = slugTexto(valor);
    setP(proximo);
    if (!nova) auto.agendar(proximo);
  };

  const criar = async () => {
    if (!p.titulo.trim()) return setErro("Dê um título à página.");
    if (estado.paginas.some((x) => x.slug === p.slug)) return setErro("Já existe uma página com esse endereço; mude o título.");
    try {
      await gravar("paginas", p);
      aoFechar();
    } catch (e) {
      setErro(`Não salvou: ${e.message}`);
    }
  };

  return (
    <Modal titulo={nova ? "Nova página" : `Editar: ${p.titulo}`} aberto aoFechar={aoFechar} largura="max-w-3xl">
      <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_8rem]">
        <Campo id="pg-titulo" rotulo="Título">
          <Entrada id="pg-titulo" valor={p.titulo} aoMudar={(v) => mudar("titulo", v)} />
        </Campo>
        <Campo id="pg-ordem" rotulo="Ordem">
          <Entrada id="pg-ordem" tipo="number" valor={p.ordem} aoMudar={(v) => mudar("ordem", Number(v) || 0)} />
        </Campo>
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-4">
        <Interruptor id="pg-publico" marcado={p.publico} aoMudar={(v) => mudar("publico", v)} rotulo={p.publico ? "Pública: os jogadores veem" : "Só o mestre vê"} />
        <Botao pequeno variante="fantasma" onClick={() => setVer(!ver)}>
          {ver ? "Editar texto" : "Ver como fica"}
        </Botao>
      </div>
      <div className="mt-3">
        {ver ? (
          <div className="max-h-[50vh] overflow-y-auto rounded-lg border border-borda p-4">
            <Markdown texto={p.corpo} ruleset={ruleset} prefixo="previa" />
          </div>
        ) : (
          <Campo id="pg-corpo" rotulo="Texto" dica="## e ### para títulos, **negrito**, listas com - ou 1., tabelas com |. {{tabela:origens}} insere uma tabela do sistema.">
            <AreaTexto id="pg-corpo" linhas={18} valor={p.corpo} aoMudar={(v) => mudar("corpo", v)} className="font-mono text-sm" placeholder={seccao === "campanha" ? GUIA_CAMPANHA : ""} />
          </Campo>
        )}
      </div>
      {erro && <p role="alert" className="mt-3 text-sm text-erro">{erro}</p>}
      <div className="mt-4 flex flex-wrap items-center justify-end gap-3">
        {!nova && <StatusSalvamento st={auto.st} aoTentarDeNovo={auto.salvarAgora} />}
        {nova ? (
          <>
            <Botao onClick={aoFechar}>Cancelar</Botao>
            <Botao variante="primario" onClick={criar}>Criar página</Botao>
          </>
        ) : (
          <Botao onClick={aoFechar}>Fechar</Botao>
        )}
      </div>
    </Modal>
  );
}

// ---------------------------------------------------------------------------
// Mundo e Campanha: páginas de texto com índice ao lado (no computador)
// ---------------------------------------------------------------------------

const GUIA_CAMPANHA = [
  "## Premissa",
  "Em duas ou três frases: do que trata a campanha.",
  "",
  "## Onde e quando começa",
  "",
  "## Quem são os personagens",
  "O que os une e por que estão juntos.",
  "",
  "## O que os jogadores sabem no começo",
  "",
  "## Tom e limites",
].join("\n");

function IndiceDePaginas({ paginas }) {
  const rolar = (id) => document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
  return (
    <nav aria-label="Nesta seção" className="text-sm">
      <p className="px-2 pb-1 text-xs font-medium uppercase tracking-wider text-apagado">Nesta seção</p>
      <ol className="space-y-1">
        {paginas.map((p) => {
          const subtitulos = blocos(p.corpo).filter((b) => b.tipo === "h2").map((b) => b.texto);
          return (
            <li key={p.id}>
              <button type="button" onClick={() => rolar(`pag-${p.slug}`)} className="w-full rounded-md px-2 py-1.5 text-left font-medium hover:bg-superficie-2">
                {p.titulo}
              </button>
              {subtitulos.length > 0 && (
                <ol className="ml-3 border-l border-borda pl-2">
                  {subtitulos.map((t) => (
                    <li key={t}>
                      <button type="button" onClick={() => rolar(`${p.slug}-${slugTexto(t)}`)} className="w-full rounded-md px-2 py-1 text-left text-suave hover:bg-superficie-2 hover:text-texto">
                        {t}
                      </button>
                    </li>
                  ))}
                </ol>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

function SecaoDePaginas({ seccao, titulo, sub, vazioPublico, vazioMestre, lateral }) {
  const loja = useLoja();
  const [editando, setEditando] = useState(null);
  const { ruleset } = rulesetAtivo();
  const mestre = ehMestre();
  const paginas = loja.paginas
    .filter((p) => p.seccao === seccao && (p.publico || mestre))
    .filter((p) => mestre || p.corpo.trim())
    .sort((a, b) => a.ordem - b.ordem);
  return (
    <main className="mx-auto w-full max-w-[1400px] px-4 py-8 lg:px-8">
      <Titulo sub={sub} acoes={mestre && <Botao variante="primario" onClick={() => setEditando("nova")}>Nova página</Botao>}>{titulo}</Titulo>
      <div className={`mt-8 grid gap-10 lg:grid-cols-[14rem_minmax(0,1fr)] ${lateral ? "xl:grid-cols-[14rem_minmax(0,1fr)_20rem]" : ""}`}>
        <aside className="hidden lg:block">
          <div className="sticky top-20">{paginas.length > 0 && <IndiceDePaginas paginas={paginas} />}</div>
        </aside>
        <div className="min-w-0 space-y-14">
          {paginas.length === 0 && <Vazio titulo={mestre ? vazioMestre : vazioPublico} />}
          {paginas.map((p) => (
            <article key={p.id} id={`pag-${p.slug}`} className="scroll-mt-20">
              <div className="flex flex-wrap items-center gap-2 border-b border-borda pb-2">
                <h2 className="mr-auto text-2xl font-semibold tracking-tight">{p.titulo}</h2>
                {!p.publico && <span className="rounded-full border border-pendente/40 px-2 py-0.5 text-xs text-pendente">só mestre</span>}
                {mestre && <Botao pequeno onClick={() => setEditando(p)}>{p.corpo.trim() ? "Editar" : "Escrever"}</Botao>}
              </div>
              <div className="mt-3">
                {p.corpo.trim() ? (
                  <Markdown texto={p.corpo} ruleset={ruleset} prefixo={p.slug} />
                ) : (
                  <button
                    type="button"
                    onClick={() => setEditando(p)}
                    className="block w-full rounded-xl border border-dashed border-borda-forte px-6 py-10 text-left hover:border-aura/60 hover:bg-superficie"
                  >
                    <span className="block font-medium">Espaço reservado. Clique para escrever.</span>
                    <span className="mt-2 block max-w-prose text-sm text-suave">
                      Uma ideia de roteiro: premissa; onde e quando começa; quem são os personagens; o que os jogadores sabem no começo; tom e limites.
                      Enquanto estiver marcada como “só mestre”, os jogadores não veem.
                    </span>
                  </button>
                )}
              </div>
            </article>
          ))}
        </div>
        {lateral && <aside className="hidden xl:block"><div className="sticky top-20 space-y-4">{lateral}</div></aside>}
      </div>
      {editando && <EditorPagina pagina={editando === "nova" ? null : editando} seccao={seccao} aoFechar={() => setEditando(null)} />}
    </main>
  );
}

export function Mundo() {
  const { ruleset } = rulesetAtivo();
  return (
    <SecaoDePaginas
      seccao="mundo"
      titulo="Mundo"
      vazioPublico="O mestre ainda não escreveu o mundo. Volte depois."
      vazioMestre="Use “Nova página” para escrever a explicação do mundo. O começo da primeira página vira o resumo da capa."
      lateral={
        ruleset && (
          <>
            <Painel titulo="Os tipos de Nen">
              <Hexagono r={ruleset} compacto />
              <p className="mt-2 text-xs text-suave">Clique num tipo para ver a afinidade com os outros.</p>
            </Painel>
            <Painel>
              <p className="text-sm text-suave">As regras completas estão no Sistema; a ficha inteira, com os cálculos, no Modelo de ficha.</p>
              <div className="mt-3 flex flex-wrap gap-2">
                <Botao pequeno onClick={() => ir("sistema")}>Sistema</Botao>
                <Botao pequeno onClick={() => ir("modelo")}>Modelo de ficha</Botao>
              </div>
            </Painel>
          </>
        )
      }
    />
  );
}

export function Campanha() {
  const loja = useLoja();
  const mestre = ehMestre();
  const proxima = [...loja.sessoes].filter((x) => x.status === "planejada").sort((a, b) => a.numero - b.numero)[0];
  return (
    <SecaoDePaginas
      seccao="campanha"
      titulo="Campanha"
      sub={mestre ? "O que os jogadores podem ler sobre a campanha. Anotações só suas ficam em Sessões." : null}
      vazioPublico="O mestre ainda está escrevendo sobre a campanha."
      vazioMestre="Use “Nova página” para começar a escrever sobre a campanha."
      lateral={
        mestre && (
          <Painel titulo="Só para você">
            <p className="text-sm text-suave">Páginas marcadas como “só mestre” não aparecem para os jogadores. O que aconteceu em cada sessão, os detalhes e as ideias ficam em Sessões.</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <Botao pequeno onClick={() => ir("sessoes")}>Sessões</Botao>
              {proxima && <Botao pequeno onClick={() => ir(`sessao-${proxima.id}`)}>Preparar a sessão {proxima.numero}</Botao>}
            </div>
          </Painel>
        )
      }
    />
  );
}

// ---------------------------------------------------------------------------
// Sistema: texto das páginas + tabelas do ruleset, índice lateral e busca
// ---------------------------------------------------------------------------

function contar(texto, termo) {
  if (!termo) return 0;
  const base = semAcento(texto);
  const alvo = semAcento(termo);
  let n = 0;
  let i = base.indexOf(alvo);
  while (i >= 0) {
    n++;
    i = base.indexOf(alvo, i + alvo.length);
  }
  return n;
}

export function Sistema() {
  const loja = useLoja();
  const { ruleset, erros } = rulesetAtivo();
  const [termo, setTermo] = useState("");
  const [editando, setEditando] = useState(null);
  const mestre = ehMestre();
  const paginas = loja.paginas.filter((p) => p.seccao === "sistema" && (p.publico || mestre)).sort((a, b) => a.ordem - b.ordem);

  const indice = useMemo(
    () =>
      paginas.map((p) => {
        const bs = blocos(p.corpo);
        const texto =
          p.titulo +
          " " +
          bs.map((b) => (b.tipo === "tabela" ? textoDaTabela(b.nome, ruleset) : b.tipo === "md-tabela" ? [b.cabecalho, ...b.linhas].flat().join(" ") : b.texto ?? (b.itens ?? []).join(" "))).join(" ");
        return { p, subtitulos: bs.filter((b) => b.tipo === "h3").map((b) => b.texto), texto };
      }),
    [paginas, ruleset],
  );
  const t = termo.trim().length >= 2 ? termo.trim() : "";
  const comContagem = indice.map((x) => ({ ...x, n: contar(x.texto.replace(/\*\*/g, ""), t) }));
  const visiveis = t ? comContagem.filter((x) => x.n > 0) : comContagem;
  const total = comContagem.reduce((s, x) => s + x.n, 0);
  const rolar = (id) => document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });

  const Busca = (
    <div>
      <label htmlFor="busca-sistema" className="block text-sm font-medium text-suave">Buscar nas regras</label>
      <input
        id="busca-sistema"
        type="search"
        value={termo}
        onChange={(e) => setTermo(e.currentTarget.value)}
        placeholder="ex.: Fluxo, agarrado, Gyo"
        className="mt-1 block h-11 w-full rounded-lg border border-borda bg-superficie-2 px-3 text-base outline-none focus:border-aura"
      />
      {t && <p className="mt-1 text-xs text-suave">{total} ocorrência(s) em {visiveis.length} seção(ões)</p>}
    </div>
  );
  const Indice = (
    <nav aria-label="Índice das regras" className="mt-4 text-sm">
      <ol className="space-y-1">
        {visiveis.map(({ p, subtitulos, n }) => (
          <li key={p.id}>
            <button type="button" onClick={() => rolar(`sec-${p.slug}`)} className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left hover:bg-superficie-2">
              <span className="mr-auto">{p.titulo}</span>
              {t && <span className="rounded-full bg-aura-fundo px-1.5 text-xs text-aura">{n}</span>}
            </button>
            {!t && subtitulos.length > 0 && (
              <ol className="ml-3 border-l border-borda pl-2">
                {subtitulos.map((s) => (
                  <li key={s}>
                    <button type="button" onClick={() => rolar(`${p.slug}-${slugTexto(s)}`)} className="w-full rounded-md px-2 py-1 text-left text-suave hover:bg-superficie-2 hover:text-texto">
                      {s}
                    </button>
                  </li>
                ))}
              </ol>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );

  return (
    <main className="mx-auto w-full max-w-[1400px] px-4 py-8 lg:px-8">
      <Titulo sub={ruleset ? `Tabelas geradas da versão ${docRulesetAtivo()?.versao ?? 1} do ruleset. Mudou o ruleset, muda esta página.` : null}>
        Sistema
      </Titulo>
      {!ruleset && (
        <p role="alert" className="mt-4 rounded-lg border border-erro/40 bg-erro-fundo px-3 py-2 text-sm text-erro">
          O ruleset ativo tem erros e as tabelas não podem ser geradas: {erros.slice(0, 3).map((e) => e.mensagem).join("; ")}
        </p>
      )}
      <div className="mt-6 grid gap-10 lg:grid-cols-[16rem_minmax(0,1fr)]">
        <aside className="hidden lg:block">
          <div className="sticky top-20 max-h-[calc(100vh-6rem)] overflow-y-auto pr-1">
            {Busca}
            {Indice}
          </div>
        </aside>
        <div className="lg:hidden">
          {Busca}
          <details className="mt-3 rounded-lg border border-borda bg-superficie px-3 py-2">
            <summary className="min-h-9 cursor-pointer py-1 text-sm font-medium">Índice</summary>
            {Indice}
          </details>
        </div>
        <div className="min-w-0 space-y-14">
          {visiveis.length === 0 && <Vazio titulo={`Nada encontrado para “${t}”.`} />}
          {visiveis.map(({ p }) => (
            <section key={p.id} id={`sec-${p.slug}`} className="scroll-mt-20">
              <div className="flex flex-wrap items-center gap-2 border-b border-borda pb-2">
                <h2 className="mr-auto text-2xl font-semibold tracking-tight">
                  <Inline texto={p.titulo} realce={t} />
                </h2>
                {!p.publico && <span className="rounded-full border border-pendente/40 px-2 py-0.5 text-xs text-pendente">só mestre</span>}
                {mestre && <Botao pequeno onClick={() => setEditando(p)}>Editar texto</Botao>}
              </div>
              <div className="mt-4">
                <Markdown texto={p.corpo} ruleset={ruleset} realce={t} prefixo={p.slug} />
              </div>
            </section>
          ))}
        </div>
      </div>
      {editando && <EditorPagina pagina={editando} seccao="sistema" aoFechar={() => setEditando(null)} />}
    </main>
  );
}
