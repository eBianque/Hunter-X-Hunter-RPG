"use client";

// Fichas: lista (NPCs e bestiário), ficha (ver e editar) e modo mesa.
// Tudo o que aparece calculado sai de derive(ficha, ruleset ativo) na hora.
import { useEffect, useMemo, useState } from "react";
import { verificarCriacao } from "@/lib/regras/criacao";
import { derive } from "@/lib/regras/derive";
import { custoSugerido, lerHatsu } from "@/lib/regras/hatsu";
import { agoraIso, apagar, docRulesetAtivo, gravar, novoId, rulesetAtivo, useLoja } from "../loja";
import { semAcento } from "../md";
import {
  Botao, Campo, Confirmar, Entrada, Link, Painel, Selecao, Selo, StatusSalvamento, Titulo, Vazio, clonar, ir, useAutoSalvar,
} from "../ui";
import { EXTRAS, FolhaFicha, IndiceDaFolha, LinhaDeDano } from "./folha";

// ---------------------------------------------------------------------------
// Apoio
// ---------------------------------------------------------------------------

export function fichaVazia(tipo) {
  return {
    id: novoId(),
    tipo,
    nome: "",
    dono_id: null,
    ruleset_id: docRulesetAtivo()?.id ?? null,
    origem_id: null,
    tipo_nen_id: null,
    nao_desperto: tipo === "fera",
    pericias: {},
    pericias_nen: {},
    habilidades: [],
    hatsu: [],
    extra: {},
    nivel_ameaca: null,
    tags: [],
    notas: "",
    publico: false,
    criado_em: agoraIso(),
    atualizado_em: agoraIso(),
  };
}

/** Rascunho entregue pelo gerador, aberto em #npc-novo. */
let rascunhoDoGerador = null;
export function abrirRascunho(ficha) {
  rascunhoDoGerador = ficha;
  ir("npc-novo");
}

const nivelNome = (r, id) => r?.gerador?.niveis.find((n) => n.id === id)?.nome ?? id ?? "—";
const rotaFicha = (f) => `${f.tipo === "fera" ? "fera" : "npc"}-${f.id}`;
const rotaLista = (tipo) => (tipo === "fera" ? "bestiario" : "npcs");

/** Sigla do atributo: "Vida (PV)" → PV; sem parênteses → nome. */
function sigla(nome) {
  return /\(([^)]+)\)\s*$/.exec(nome)?.[1] ?? nome;
}
function semSigla(nome) {
  return nome.replace(/\s*\([^)]*\)\s*$/, "");
}

function Valor({ v, className = "" }) {
  if (v === null || v === undefined) return <span className={`text-apagado ${className}`}>—</span>;
  if (typeof v === "object") {
    return v.valor === null ? (
      <span className={`text-erro ${className}`} title={v.erro}>
        erro
      </span>
    ) : (
      <span className={className}>{v.valor}</span>
    );
  }
  return <span className={className}>{v}</span>;
}

// ---------------------------------------------------------------------------
// Statblock (ver)
// ---------------------------------------------------------------------------

export function Atributos({ d, grande = false }) {
  return (
    <div className={`grid gap-2 ${grande ? "grid-cols-3" : "grid-cols-3 sm:grid-cols-6"}`}>
      {d.atributos.map((a) => (
        <div key={a.id} className="rounded-lg border border-borda bg-superficie-2 px-3 py-2" title={a.se_zerar && a.se_zerar !== "—" ? `Se zerar: ${a.se_zerar}` : a.nota}>
          <div className={`${grande ? "text-3xl" : "text-2xl"} font-semibold tabular-nums leading-none`}>
            <Valor v={a.valor === null ? a : a.valor} />
          </div>
          <div className={`mt-1 ${grande ? "text-sm" : "text-xs"} text-suave`}>{grande ? semSigla(a.nome).replace("Pontos de Esforço", "Esforço") + (sigla(a.nome) !== a.nome ? ` ${sigla(a.nome)}` : "") : sigla(a.nome)}</div>
        </div>
      ))}
    </div>
  );
}

function LinhaPericia({ p, grande }) {
  const mexida = p.comprados > 0 || p.origem > 0;
  return (
    <div className={`grid grid-cols-[minmax(0,1fr)_2.1em_1.8em_1.8em] items-baseline gap-1 border-b border-borda/60 py-0.5 leading-tight ${grande ? "text-lg" : "text-[13px] sm:text-sm"} ${mexida ? "" : "text-apagado"}`}>
      <span>
        {p.nome}
        {p.origem > 0 && <span className="ml-1 inline-block size-1.5 rounded-full bg-aura align-middle" title="perícia da origem" />}
      </span>
      <span className={`text-right font-semibold tabular-nums ${mexida ? "text-texto" : ""}`}>{p.total}</span>
      <span className="text-right tabular-nums"><Valor v={p.dificil} /></span>
      <span className="text-right tabular-nums"><Valor v={p.extremo} /></span>
    </div>
  );
}

export function Pericias({ d, grande = false }) {
  return (
    <div className={grande ? "space-y-4" : "columns-1 gap-x-6 sm:columns-2 lg:columns-3"}>
      {d.grupos.map((g) => (
        <div key={g.id} className="mb-3 min-w-0 break-inside-avoid">
          <div className={`grid grid-cols-[minmax(0,1fr)_2.1em_1.8em_1.8em] gap-1 pb-0.5 ${grande ? "text-sm" : "text-xs"} text-suave`}>
            <span className="font-medium text-texto">{g.nome}</span>
            <span className="text-right">%</span>
            <span className="text-right">½</span>
            <span className="text-right">⅕</span>
          </div>
          {g.pericias.map((p) => (
            <LinhaPericia key={p.id} p={p} grande={grande} />
          ))}
        </div>
      ))}
    </div>
  );
}

export function Nen({ d, grande = false }) {
  if (!d.desperto) return <p className="text-suave">Não desperto: Nen 0 em todas as técnicas, sem Aura e sem Hatsu.</p>;
  const bloqueadas = d.tecnicas.filter((t) => !t.liberada);
  return (
    <>
    <div className={`grid gap-2 ${grande ? "grid-cols-2" : "grid-cols-2 sm:grid-cols-3 lg:grid-cols-5"}`}>
      {d.tecnicas.filter((t) => t.liberada).map((t) => (
        <div key={t.id} className={`rounded-lg border px-3 py-2 ${t.liberada ? "border-borda bg-superficie-2" : "border-dashed border-borda text-apagado"}`}>
          <div className="flex items-baseline justify-between gap-2">
            <span className={grande ? "text-lg" : "text-sm"}>{t.nome}</span>
            <span className={`${grande ? "text-2xl" : "text-lg"} font-semibold tabular-nums`}>{t.valor ?? "—"}</span>
          </div>
          <div className="text-xs text-suave">
            {t.liberada ? (
              <>
                ½ <Valor v={t.dificil} /> · ⅕ <Valor v={t.extremo} />
                {t.custo ? ` · ${t.custo}` : ""}
              </>
            ) : (
              "bloqueada"
            )}
          </div>
        </div>
      ))}
    </div>
    {bloqueadas.length > 0 && <p className={`mt-2 ${grande ? "text-base" : "text-sm"} text-apagado`}>Bloqueadas: {bloqueadas.map((t) => t.nome).join(", ")}</p>}
    </>
  );
}

export function Habilidades({ d }) {
  if (!d.habilidades.length && !d.orfaos.habilidades.length) return <p className="text-suave">Nenhuma habilidade geral.</p>;
  return (
    <ul className="space-y-2">
      {d.habilidades.map((h) => (
        <li key={h.id} className="rounded-lg border border-borda bg-superficie-2 px-3 py-2">
          <div className="flex flex-wrap items-baseline gap-2">
            <span className="font-medium">{h.nome}</span>
            <Selo>{h.custo}</Selo>
            {!h.cumpre && (
              <Selo cor="aviso">
                falta {h.requisitos.filter((q) => !q.ok).map((q) => `${q.nome} ${q.minimo}`).join(", ")}
              </Selo>
            )}
          </div>
          <p className="mt-1 text-sm text-suave">{h.efeito}</p>
        </li>
      ))}
      {d.orfaos.habilidades.map((id) => (
        <li key={id} className="rounded-lg border border-erro/40 px-3 py-2 text-sm text-erro">
          “{id}” não existe mais no sistema.
        </li>
      ))}
    </ul>
  );
}

function HatsuVer({ f, d, r }) {
  const lista = (f.hatsu ?? []).map(lerHatsu);
  if (!d.desperto) return null;
  if (!lista.length) return <p className="text-suave">Nenhuma habilidade de Hatsu escrita ainda.</p>;
  return (
    <div className="grid gap-3 md:grid-cols-2">
      {lista.map((h) => {
        const pericia = d.pericias.find((p) => p.id === h.teste);
        const c = custoSugerido(h, f.tipo_nen_id, r);
        const custo = h.custo_pa ?? c.custo;
        return (
          <article key={h.id} className="rounded-lg border border-aura/30 bg-aura-fundo/40 p-3">
            <div className="flex flex-wrap items-baseline gap-2">
              <h4 className="mr-auto font-semibold">{h.nome || "Hatsu sem nome"}</h4>
              <Selo cor="aura">{custo ?? "?"} PA</Selo>
            </div>
            <dl className="mt-2 grid grid-cols-[auto_minmax(0,1fr)] gap-x-3 gap-y-1 text-sm">
              {pericia && (
                <>
                  <dt className="text-suave">Teste</dt>
                  <dd>
                    {pericia.nome} {pericia.total} · ½ <Valor v={pericia.dificil} /> · ⅕ <Valor v={pericia.extremo} />
                  </dd>
                </>
              )}
              {h.caracteristicas.length > 0 && (
                <>
                  <dt className="text-suave">Características</dt>
                  <dd>{h.caracteristicas.map((id) => r.hatsu.caracteristicas.find((x) => x.id === id)?.nome ?? id).join(", ")}</dd>
                </>
              )}
              {h.grau && (
                <>
                  <dt className="text-suave">Grau</dt>
                  <dd>{r.hatsu.graus.find((g) => g.id === h.grau)?.nome ?? h.grau}</dd>
                </>
              )}
              {h.mao && (
                <>
                  <dt className="text-suave">Mão</dt>
                  <dd>{r.janken.abordagens.find((a) => a.id === h.mao)?.nome ?? h.mao}</dd>
                </>
              )}
            </dl>
            {h.efeito && <p className="mt-2 text-sm">{h.efeito}</p>}
            {h.fora_de_combate && <p className="mt-1 text-sm text-suave">Fora de combate: {h.fora_de_combate}</p>}
            {h.condicoes_texto && <p className="mt-1 text-sm text-suave">Condições: {h.condicoes_texto}</p>}
          </article>
        );
      })}
    </div>
  );
}

const Dano = LinhaDeDano;

function Janken({ d, r }) {
  if (!d.tipo_nen) return null;
  const mao = r.janken.abordagens.find((a) => a.id === d.tipo_nen.mao_natural);
  return (
    <p className="text-sm">
      <span className="text-suave">Mão natural </span>
      <strong>{mao?.nome}</strong>
      <span className="text-suave"> · Estilo </span>
      <strong>{d.tipo_nen.estilo.nome}</strong>
      <span className="text-suave">: {d.tipo_nen.estilo.efeito}</span>
    </p>
  );
}

function Orcamento({ c, tipo }) {
  return (
    <div className="space-y-3 text-sm">
      <div className="grid grid-cols-2 gap-2">
        <div className="rounded-lg bg-superficie-2 px-3 py-2">
          <div className="text-suave">Perícias</div>
          <div className="tabular-nums">
            <strong className={c.pericias.restam < 0 ? "text-pendente" : ""}>{c.pericias.gastos}</strong> / {c.pericias.total}
            <span className="text-suave"> · restam {c.pericias.restam}</span>
          </div>
        </div>
        <div className="rounded-lg bg-superficie-2 px-3 py-2">
          <div className="text-suave">Nen</div>
          <div className="tabular-nums">
            <strong className={c.nen.restam < 0 ? "text-pendente" : ""}>{c.nen.gastos}</strong> / {c.nen.total}
            <span className="text-suave"> · restam {c.nen.restam}</span>
          </div>
        </div>
      </div>
      <p className="text-xs text-suave">
        Hatsu {c.hatsu.criadas}/{c.hatsu.limite} · avançadas {c.avancadas.liberadas}/{c.avancadas.limite} · máx. {c.pericias.maximo} por perícia e {c.nen.maximo} por técnica
      </p>
      {c.avisos.length > 0 ? (
        <ul className="space-y-1">
          {c.avisos.map((a, i) => (
            <li key={i} className={`rounded-md px-2 py-1 ${c.bloqueia ? "bg-erro-fundo text-erro" : "bg-pendente/10 text-pendente"}`}>
              {a.mensagem}
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-salvo">Dentro do padrão de criação.</p>
      )}
      {tipo !== "jogador" && <p className="text-xs text-apagado">Informativo: para NPC e fera o orçamento nunca impede salvar.</p>}
    </div>
  );
}

function Cabecalho({ f, d, r }) {
  return (
    <div className="flex flex-wrap items-center gap-2 text-sm text-suave">
      <Selo cor={f.tipo === "fera" ? "aviso" : "neutro"}>{f.tipo === "fera" ? "Fera" : "NPC"}</Selo>
      {f.nivel_ameaca && <Selo>{nivelNome(r, f.nivel_ameaca)}</Selo>}
      {d.origem && <span>{d.origem.nome}</span>}
      <span>·</span>
      <span>{d.desperto ? (d.tipo_nen?.nome ?? "tipo de Nen não definido") : "Não desperto"}</span>
      {f.tags.map((t) => (
        <span key={t} className="rounded-md bg-superficie-2 px-1.5 text-xs">#{t}</span>
      ))}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Lista
// ---------------------------------------------------------------------------

function principais(d, n = 3) {
  return [...d.pericias]
    .filter((p) => p.comprados > 0 || p.origem > 0)
    .sort((a, b) => b.total - a.total)
    .slice(0, n);
}

function lerPreferencia(chave, padrao) {
  try {
    return localStorage.getItem(chave) ?? padrao;
  } catch {
    return padrao;
  }
}
function guardarPreferencia(chave, valor) {
  try {
    localStorage.setItem(chave, valor);
  } catch {
    /* sem localStorage */
  }
}

export function ListaFichas({ tipo }) {
  const loja = useLoja();
  const { ruleset: r } = rulesetAtivo();
  const [busca, setBusca] = useState("");
  const [tag, setTag] = useState("");
  const [nivel, setNivel] = useState("");
  const [nen, setNen] = useState("");
  const [vista, setVista] = useState(() => lerPreferencia("hxh-vista", window.innerWidth >= 1024 ? "tabela" : "cartoes"));
  const [marcadas, setMarcadas] = useState([]);
  const marcar = (id) => setMarcadas((m) => (m.includes(id) ? m.filter((x) => x !== id) : [...m, id]));
  const trocarVista = (v) => {
    setVista(v);
    guardarPreferencia("hxh-vista", v);
  };

  const todas = loja.fichas.filter((f) => f.tipo === tipo);
  const tags = [...new Set(todas.flatMap((f) => f.tags))].sort();
  const linhas = useMemo(
    () =>
      todas
        .filter((f) => !busca || semAcento(f.nome).includes(semAcento(busca)))
        .filter((f) => !tag || f.tags.includes(tag))
        .filter((f) => !nivel || f.nivel_ameaca === nivel)
        .filter((f) => !nen || (nen === "_nao" ? f.nao_desperto : !f.nao_desperto && f.tipo_nen_id === nen))
        .sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"))
        .map((f) => {
          const d = derive(f, r);
          return { f, d, c: verificarCriacao(f, r, d) };
        }),
    [todas, busca, tag, nivel, nen, r],
  );

  if (!r) return <main className="mx-auto max-w-6xl px-4 py-8"><Vazio titulo="O ruleset ativo tem erros. Corrija no editor do sistema." /></main>;
  const marcadasVisiveis = marcadas.filter((id) => linhas.some((l) => l.f.id === id));
  const titulo = tipo === "fera" ? "Bestiário" : "NPCs";
  const atr = (d, id) => d.atributos.find((a) => a.id === id)?.valor ?? "—";

  return (
    <main className="mx-auto w-full max-w-[1480px] px-4 py-8 lg:px-8">
      <Titulo
        sub={!loja.mestreCarregado ? "Carregando fichas…" : `${todas.length} ${tipo === "fera" ? "fera(s)" : "NPC(s)"}${todas.some((f) => f.tags.includes("exemplo")) ? " · os marcados #exemplo são de demonstração" : ""}`}
        acoes={
          <>
            {vista === "tabela" && marcadasVisiveis.length > 0 && (
              <Botao onClick={() => ir(`mesa-${marcadasVisiveis.join("--")}`)}>Abrir {marcadasVisiveis.length} na mesa</Botao>
            )}
            <Botao variante="primario" onClick={() => ir(tipo === "fera" ? "fera-nova" : "npc-novo")}>{tipo === "fera" ? "Nova fera" : "Novo NPC"}</Botao>
          </>
        }
      >
        {titulo}
      </Titulo>

      <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-[minmax(0,2fr)_repeat(3,minmax(0,1fr))_auto]">
        <Campo id="f-busca" rotulo="Nome" dica={<span className="hidden lg:inline">Atalho: tecla /</span>}>
          <Entrada id="f-busca" tipo="search" valor={busca} aoMudar={setBusca} placeholder="Buscar por nome" />
        </Campo>
        <Campo id="f-tag" rotulo="Tag">
          <Selecao id="f-tag" valor={tag} aoMudar={setTag} vazio="Todas" opcoes={tags.map((t) => ({ valor: t, rotulo: `#${t}` }))} />
        </Campo>
        <Campo id="f-nivel" rotulo="Nível de ameaça">
          <Selecao id="f-nivel" valor={nivel} aoMudar={setNivel} vazio="Todos" opcoes={(r.gerador?.niveis ?? []).map((n) => ({ valor: n.id, rotulo: n.nome }))} />
        </Campo>
        <Campo id="f-nen" rotulo="Tipo de Nen">
          <Selecao id="f-nen" valor={nen} aoMudar={setNen} vazio="Todos" opcoes={[...r.tipos_nen.map((t) => ({ valor: t.id, rotulo: t.nome })), { valor: "_nao", rotulo: "Não desperto" }]} />
        </Campo>
        <div className="flex items-end">
          <div role="group" aria-label="Forma de ver" className="inline-flex h-11 rounded-lg border border-borda p-1">
            {[
              ["cartoes", "Cartões"],
              ["tabela", "Tabela"],
            ].map(([v, rot]) => (
              <button key={v} type="button" aria-pressed={vista === v} onClick={() => trocarVista(v)} className={`rounded-md px-3 text-sm ${vista === v ? "bg-superficie-2 text-texto" : "text-suave"}`}>
                {rot}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="mt-6">
        {linhas.length === 0 ? (
          <Vazio titulo={todas.length ? "Nenhuma ficha com esses filtros." : `Nenhuma ${tipo === "fera" ? "fera" : "ficha"} ainda.`} />
        ) : vista === "cartoes" ? (
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
            {linhas.map(({ f, d, c }) => (
              <article key={f.id} className="flex flex-col rounded-xl border border-borda bg-superficie p-4 transition hover:border-borda-forte">
                <div className="flex items-start gap-2">
                  <Link para={rotaFicha(f)} className="mr-auto text-lg font-semibold hover:text-aura">
                    {f.nome || "Sem nome"}
                  </Link>
                  {f.nivel_ameaca && <Selo>{nivelNome(r, f.nivel_ameaca)}</Selo>}
                </div>
                <p className="mt-0.5 text-sm text-suave">
                  {tipo === "fera" ? (f.extra?.tamanho || "Tamanho não anotado") : `${d.origem?.nome ?? "Sem origem"} · ${d.desperto ? (d.tipo_nen?.nome ?? "Nen sem tipo") : "Não desperto"}`}
                </p>
                <div className="mt-3 grid grid-cols-3 gap-2 text-center">
                  {["vida", "pe", "aura"].map((id) => (
                    <div key={id} className="rounded-lg bg-superficie-2 py-1.5">
                      <div className="text-xl font-semibold tabular-nums">{atr(d, id)}</div>
                      <div className="text-xs text-suave">{sigla(d.atributos.find((a) => a.id === id)?.nome ?? id)}</div>
                    </div>
                  ))}
                </div>
                <p className="mt-3 text-sm">
                  {principais(d).map((p, i) => (
                    <span key={p.id} className="whitespace-nowrap">
                      {i > 0 && <span className="text-apagado"> · </span>}
                      {p.nome} <strong className="tabular-nums">{p.total}</strong>
                    </span>
                  ))}
                </p>
                <div className="mt-3 flex flex-wrap gap-1">
                  {f.tags.map((t) => (
                    <span key={t} className="rounded-md bg-superficie-2 px-1.5 text-xs text-suave">#{t}</span>
                  ))}
                  {c.avisos.length > 0 && <Selo cor="aviso">{c.avisos.length} aviso(s)</Selo>}
                </div>
                <div className="mt-auto flex gap-2 pt-4">
                  <Botao pequeno onClick={() => ir(rotaFicha(f))}>Abrir</Botao>
                  <Botao pequeno variante="fantasma" onClick={() => ir(`mesa-${f.id}`)}>Mesa</Botao>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <div className="tabela-rolagem">
            <table className="tabela densa">
              <thead>
                <tr>
                  <th className="w-8"><span className="sr-only">Marcar para a mesa</span></th>
                  <th>Nome</th>
                  <th>Nível</th>
                  {tipo === "fera" ? <th>Tamanho</th> : <th>Origem</th>}
                  <th>Nen</th>
                  <th className="num">Vida</th>
                  <th className="num">PE</th>
                  <th className="num">Aura</th>
                  <th className="num">Fluxo</th>
                  <th>Principais</th>
                  <th>Tags</th>
                  <th><span className="sr-only">Ações</span></th>
                </tr>
              </thead>
              <tbody>
                {linhas.map(({ f, d }) => (
                  <tr key={f.id} className={marcadas.includes(f.id) ? "bg-aura-fundo/30" : ""}>
                    <td>
                      <input type="checkbox" aria-label={`Marcar ${f.nome} para a mesa`} checked={marcadas.includes(f.id)} onChange={() => marcar(f.id)} className="size-4 accent-[var(--color-aura)]" />
                    </td>
                    <td><Link para={rotaFicha(f)} className="font-medium hover:text-aura">{f.nome || "Sem nome"}</Link></td>
                    <td>{nivelNome(r, f.nivel_ameaca)}</td>
                    <td>{tipo === "fera" ? (f.extra?.tamanho ?? "") : (d.origem?.nome ?? "—")}</td>
                    <td>{d.desperto ? (d.tipo_nen?.nome ?? "—") : "não desperto"}</td>
                    <td className="num">{atr(d, "vida")}</td>
                    <td className="num">{atr(d, "pe")}</td>
                    <td className="num">{atr(d, "aura")}</td>
                    <td className="num">{atr(d, "fluxo")}</td>
                    <td>{principais(d, 2).map((p) => `${p.nome} ${p.total}`).join(", ")}</td>
                    <td className="text-suave">{f.tags.map((t) => `#${t}`).join(" ")}</td>
                    <td className="text-right">
                      <Link para={`mesa-${f.id}`} className="rounded-md px-2 py-1 text-sm text-suave hover:bg-superficie-2 hover:text-texto">Mesa</Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </main>
  );
}

// ---------------------------------------------------------------------------
// Ficha: ver e editar
// ---------------------------------------------------------------------------

export function PaginaFicha({ id, tipo }) {
  const loja = useLoja();
  const { ruleset: r } = rulesetAtivo();
  const nova = id === "novo";
  const daLoja = nova ? null : loja.fichas.find((f) => f.id === id);
  const [f, setF] = useState(() => {
    if (!nova) return daLoja ? clonar(daLoja) : null;
    const rasc = rascunhoDoGerador;
    rascunhoDoGerador = null;
    return rasc ? { ...fichaVazia("npc"), ...clonar(rasc) } : fichaVazia(tipo);
  });
  const [editando, setEditando] = useState(nova);
  const [apagando, setApagando] = useState(false);
  const [erroCriar, setErroCriar] = useState(null);
  const auto = useAutoSalvar((v) => gravar("fichas", { ...v, ruleset_id: docRulesetAtivo()?.id ?? null, atualizado_em: agoraIso() }));

  // Ficha chegou depois (carregamento) ou mudou em outro aparelho enquanto só vemos.
  useEffect(() => {
    if (!nova && daLoja && (!f || (!editando && auto.st.estado !== "pendente" && auto.st.estado !== "salvando"))) setF(clonar(daLoja));
  }, [daLoja]);

  const d = useMemo(() => (f && r ? derive(f, r) : null), [f, r]);
  const c = useMemo(() => (f && r && d ? verificarCriacao(f, r, d) : null), [f, r, d]);

  if (!r) return <main className="mx-auto max-w-6xl px-4 py-8"><Vazio titulo="O ruleset ativo tem erros. Corrija no editor do sistema." /></main>;
  if (!f) {
    return (
      <main className="mx-auto max-w-6xl px-4 py-8">
        <Vazio titulo={loja.mestreCarregado ? "Ficha não encontrada." : "Carregando ficha…"}>
          <Link para={rotaLista(tipo)} className="text-aura underline">Voltar à lista</Link>
        </Vazio>
      </main>
    );
  }

  const mudar = (parcial) => {
    const proxima = { ...f, ...parcial };
    setF(proxima);
    if (!nova) auto.agendar(proxima);
  };

  const criar = async () => {
    if (!f.nome.trim()) return setErroCriar("Dê um nome à ficha antes de salvar.");
    setErroCriar(null);
    try {
      const salva = await gravar("fichas", { ...f, nome: f.nome.trim(), ruleset_id: docRulesetAtivo()?.id ?? null, criado_em: agoraIso(), atualizado_em: agoraIso() });
      ir(rotaFicha(salva));
    } catch (e) {
      setErroCriar(`Não salvou: ${e.message}`);
    }
  };

  const excluir = async () => {
    setApagando(false);
    await apagar("fichas", f.id);
    ir(rotaLista(f.tipo));
  };

  const status = nova ? { estado: "rascunho" } : auto.st;

  return (
    <main className="mx-auto w-full max-w-[1480px] px-4 py-6 lg:px-8">
      <div className="sticky top-14 z-10 -mx-4 border-b border-borda bg-fundo/95 px-4 py-3 backdrop-blur lg:-mx-8 lg:px-8">
        <div className="flex flex-wrap items-center gap-3">
          <Link para={rotaLista(f.tipo)} className="text-sm text-suave hover:text-texto">← {f.tipo === "fera" ? "Bestiário" : "NPCs"}</Link>
          <span className="hidden truncate font-semibold lg:inline">{f.nome || (nova ? "Nova ficha" : "Sem nome")}</span>
          <StatusSalvamento st={status} aoTentarDeNovo={auto.salvarAgora} />
          <div className="ml-auto flex flex-wrap gap-2">
            {!nova && (
              <>
                <Botao pequeno variante={editando ? "secundario" : "primario"} onClick={() => setEditando(!editando)}>
                  {editando ? "Ver ficha" : "Editar"}
                </Botao>
                <Botao pequeno onClick={() => ir(`mesa-${f.id}`)}>Mesa</Botao>
              </>
            )}
            {nova && <Botao pequeno variante="primario" onClick={criar}>Salvar {f.tipo === "fera" ? "fera" : "NPC"}</Botao>}
          </div>
        </div>
        {editando && d && (
          <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
            <div className="flex gap-3 overflow-x-auto">
              {d.atributos.map((a) => (
                <span key={a.id} className="whitespace-nowrap">
                  <span className="text-suave">{sigla(a.nome)} </span>
                  <strong className="tabular-nums"><Valor v={a.valor === null ? a : a.valor} /></strong>
                </span>
              ))}
              <span className="whitespace-nowrap text-suave">· perícias {c.pericias.gastos}/{c.pericias.total} · Nen {c.nen.gastos}/{c.nen.total}</span>
            </div>
            <div className="hidden lg:ml-auto lg:block">
              <IndiceDaFolha mostrarHatsu={d.desperto} />
            </div>
          </div>
        )}
        {erroCriar && <p role="alert" className="mt-2 text-sm text-erro">{erroCriar}</p>}
      </div>

      {!editando ? (
        <>
          <div className="mt-5">
            <h1 className="text-[clamp(1.75rem,3vw,2.4rem)] leading-tight font-semibold tracking-tight">{f.nome || (nova ? "Nova ficha" : "Sem nome")}</h1>
            <div className="mt-2">
              <Cabecalho f={f} d={d} r={r} />
            </div>
          </div>
          <div className="mt-6 grid gap-6 xl:grid-cols-[minmax(0,1fr)_22rem]">
            <div className="min-w-0 space-y-6">
              <div className="grid items-center gap-4 2xl:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
                <Atributos d={d} />
                <div className="space-y-1">
                  <Janken d={d} r={r} />
                  <Dano d={d} r={r} />
                </div>
              </div>
              <Painel titulo="Perícias" acoes={<span className="text-xs text-suave">% · Difícil ½ · Extremo ⅕</span>}>
                <Pericias d={d} />
              </Painel>
              <div className="grid gap-6 lg:grid-cols-2">
                <Painel titulo="Nen">
                  <Nen d={d} />
                </Painel>
                <Painel titulo="Habilidades gerais">
                  <Habilidades d={d} />
                </Painel>
              </div>
              {d.desperto && (
                <Painel titulo="Hatsu">
                  <HatsuVer f={f} d={d} r={r} />
                </Painel>
              )}
            </div>
            <aside className="space-y-4">
              <Painel titulo="Notas">
                <p className="whitespace-pre-wrap text-sm">{f.notas || <span className="text-suave">Sem notas.</span>}</p>
                {(EXTRAS[f.tipo] ?? []).some(([k]) => f.extra?.[k]) && (
                  <dl className="mt-3 space-y-1 text-sm">
                    {(EXTRAS[f.tipo] ?? []).filter(([k]) => f.extra?.[k]).map(([k, rot]) => (
                      <div key={k}>
                        <dt className="text-suave">{rot}</dt>
                        <dd>{f.extra[k]}</dd>
                      </div>
                    ))}
                  </dl>
                )}
              </Painel>
              <Painel titulo="Orçamento de criação">
                <Orcamento c={c} tipo={f.tipo} />
              </Painel>
              <Botao variante="perigo" className="w-full" onClick={() => setApagando(true)}>Excluir ficha</Botao>
            </aside>
          </div>
        </>
      ) : (
        <div className="mt-5">
          <FolhaFicha f={f} d={d} c={c} r={r} mudar={mudar} modo="npc" />
          {!nova && (
            <div className="mt-6 flex justify-end">
              <Botao variante="perigo" onClick={() => setApagando(true)}>Excluir ficha</Botao>
            </div>
          )}
        </div>
      )}
      <Confirmar
        aberto={apagando}
        titulo="Excluir ficha?"
        texto={`“${f.nome}” some da lista e das organizações. Não dá para desfazer (exceto por um backup).`}
        rotulo="Excluir"
        perigo
        aoConfirmar={excluir}
        aoFechar={() => setApagando(false)}
      />
    </main>
  );
}

// ---------------------------------------------------------------------------
// Mesa: só o que se rola. Uma ficha: três colunas no computador.
// Várias (#mesa-a--b--c): uma coluna por NPC, lado a lado, para o encontro.
// ---------------------------------------------------------------------------

function MesaTopo({ f, d, unica = false }) {
  const H = unica ? "h1" : "h2";
  return (
    <>
      <H className={`${unica ? "text-3xl" : "text-2xl"} font-semibold leading-tight`}>
        <Link para={rotaFicha(f)} className="hover:text-aura">{f.nome}</Link>
      </H>
      <p className="text-sm text-suave">
        {d.origem?.nome ?? (f.tipo === "fera" ? "Fera" : "Sem origem")} · {d.desperto ? d.tipo_nen?.nome ?? "Nen" : "não desperto"}
      </p>
    </>
  );
}

function MesaRecursos({ f, d, r }) {
  return (
    <>
      <Atributos d={d} grande />
      <div className="mt-3 rounded-lg bg-superficie px-3 py-2 text-base">
        <Dano d={d} r={r} />
        {d.tipo_nen && d.desperto && (
          <p className="mt-1 text-sm">
            Mão natural <strong>{r.janken.abordagens.find((a) => a.id === d.tipo_nen.mao_natural)?.nome}</strong> · Estilo <strong>{d.tipo_nen.estilo.nome}</strong>
          </p>
        )}
      </div>
    </>
  );
}

function MesaPericias({ d, compacta }) {
  const treinadas = d.pericias.filter((p) => p.comprados > 0 || p.origem > 0).sort((a, b) => b.total - a.total);
  return (
    <>
      <h3 className="text-sm font-medium text-suave">Perícias treinadas · % · ½ · ⅕</h3>
      <div className="mt-1">
        {treinadas.map((p) => (
          <div key={p.id} className={`grid grid-cols-[minmax(0,1fr)_3rem_2.5rem_2.5rem] items-baseline gap-x-2 border-b border-borda/60 leading-tight ${compacta ? "py-1 text-base" : "py-1.5 text-lg"}`}>
            <span>{p.nome}</span>
            <strong className={`text-right tabular-nums ${compacta ? "text-xl" : "text-2xl"}`}>{p.total}</strong>
            <span className="text-right tabular-nums text-suave">{p.dificil.valor}</span>
            <span className="text-right tabular-nums text-suave">{p.extremo.valor}</span>
          </div>
        ))}
      </div>
      <h3 className="mt-4 text-sm font-medium text-suave">Na base</h3>
      <p className="mt-1 text-sm leading-relaxed text-suave">
        {d.pericias.filter((p) => !(p.comprados > 0 || p.origem > 0)).map((p, i) => (
          <span key={p.id}>
            {i > 0 && " · "}
            <span className="whitespace-nowrap">{p.nome} <span className="text-texto tabular-nums">{p.total}</span>/{p.dificil.valor}/{p.extremo.valor}</span>
          </span>
        ))}
      </p>
    </>
  );
}

function MesaPoderes({ f, d, r, aberto }) {
  const hatsu = (f.hatsu ?? []).map(lerHatsu);
  return (
    <>
      {d.desperto && (
        <>
          <h3 className="text-sm font-medium text-suave">Nen</h3>
          <div className="mt-2">
            <Nen d={d} grande />
          </div>
        </>
      )}
      {d.habilidades.length > 0 && (
        <>
          <h3 className="mt-6 text-sm font-medium text-suave">Habilidades</h3>
          <div className="mt-1 space-y-1">
            {d.habilidades.map((h) => (
              <details key={h.id} open={aberto} className="rounded-lg bg-superficie px-3 py-1.5">
                <summary className="min-h-9 cursor-pointer py-1"><strong>{h.nome}</strong> <span className="text-sm text-suave">({h.custo})</span></summary>
                <p className="pb-1 text-sm text-suave">{h.efeito}</p>
              </details>
            ))}
          </div>
        </>
      )}
      {d.desperto && hatsu.length > 0 && (
        <>
          <h3 className="mt-6 text-sm font-medium text-suave">Hatsu</h3>
          <ul className="mt-2 space-y-3">
            {hatsu.map((h) => {
              const p = d.pericias.find((x) => x.id === h.teste);
              const custo = h.custo_pa ?? custoSugerido(h, f.tipo_nen_id, r).custo;
              return (
                <li key={h.id} className="rounded-lg border border-aura/30 bg-aura-fundo/40 p-3">
                  <strong>{h.nome || "Hatsu sem nome"}</strong> <span className="text-aura">{custo ?? "?"} PA</span>
                  {p && <p className="text-sm">{p.nome} {p.total} · ½ {p.dificil.valor} · ⅕ {p.extremo.valor}</p>}
                  {h.efeito && <p className="text-sm text-suave">{h.efeito}</p>}
                </li>
              );
            })}
          </ul>
        </>
      )}
    </>
  );
}

export function Mesa({ ids }) {
  const loja = useLoja();
  const { ruleset: r } = rulesetAtivo();
  const [extra, setExtra] = useState("");
  const fichas = ids.map((id) => loja.fichas.find((x) => x.id === id)).filter(Boolean);
  const todas = useMemo(() => fichas.map((f) => ({ f, d: r ? derive(f, r) : null })), [fichas.map((f) => f.id + f.atualizado_em).join(), r]);

  if (!fichas.length || !r) {
    return (
      <main className="mx-auto max-w-md px-4 py-8">
        <Vazio titulo={loja.mestreCarregado ? "Ficha não encontrada." : "Carregando…"} />
      </main>
    );
  }
  const trocar = (lista) => ir(`mesa-${lista.join("--")}`);
  const disponiveis = loja.fichas.filter((f) => !ids.includes(f.id)).sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"));
  const barra = (
    <div className="flex flex-wrap items-end gap-2">
      <Link para={fichas.length === 1 ? rotaFicha(fichas[0]) : "npcs"} className="mr-auto text-sm text-suave hover:text-texto">
        ← {fichas.length === 1 ? "ficha completa" : "NPCs"}
      </Link>
      <label htmlFor="mesa-add" className="sr-only">Pôr outra ficha na mesa</label>
      <select id="mesa-add" value={extra} onChange={(e) => { const v = e.currentTarget.value; setExtra(""); if (v) trocar([...ids, v]); }} className="h-9 rounded-lg border border-borda bg-superficie-2 px-2 text-sm">
        <option value="">+ pôr outra ficha na mesa</option>
        {disponiveis.map((f) => <option key={f.id} value={f.id}>{f.nome}</option>)}
      </select>
    </div>
  );

  if (todas.length === 1) {
    const { f, d } = todas[0];
    return (
      <main className="mx-auto w-full max-w-[1480px] px-4 py-5 lg:px-8">
        {barra}
        <div className="mt-3">
          <MesaTopo f={f} d={d} unica />
        </div>
        <div className="mt-4 grid gap-8 lg:grid-cols-3">
          <div><MesaRecursos f={f} d={d} r={r} /></div>
          <div><MesaPericias d={d} /></div>
          <div><MesaPoderes f={f} d={d} r={r} aberto /></div>
        </div>
      </main>
    );
  }

  return (
    <main className="w-full px-4 py-5 lg:px-8">
      {barra}
      <p className="mt-2 text-sm text-suave">{todas.length} fichas na mesa. Role para o lado se não couberem.</p>
      <div className="mt-4 flex gap-4 overflow-x-auto pb-4">
        {todas.map(({ f, d }) => (
          <section key={f.id} className="w-[23rem] flex-none rounded-xl border border-borda bg-superficie/50 p-4">
            <div className="flex items-start gap-2">
              <div className="mr-auto min-w-0"><MesaTopo f={f} d={d} /></div>
              <button type="button" aria-label={`Tirar ${f.nome} da mesa`} onClick={() => trocar(ids.filter((x) => x !== f.id))} className="rounded-md px-2 py-1 text-suave hover:bg-superficie-2 hover:text-texto">
                ×
              </button>
            </div>
            <div className="mt-3"><MesaRecursos f={f} d={d} r={r} /></div>
            <div className="mt-5"><MesaPericias d={d} compacta /></div>
            <div className="mt-5"><MesaPoderes f={f} d={d} r={r} /></div>
          </section>
        ))}
      </div>
    </main>
  );
}

export { rotaFicha, nivelNome, Cabecalho, Orcamento, EXTRAS };
