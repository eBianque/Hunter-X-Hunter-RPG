"use client";

// A folha da ficha: a mesma disposição do template da planilha (Personagem,
// Nen, Habilidades), em seções, para preencher no computador. Serve à edição
// de NPC e fera e à aba Modelo de ficha. Tudo que é número calculado sai de
// derive(ficha, ruleset ativo); aqui só se mexe em escolhas.
import { useState } from "react";
import { afinidade } from "@/lib/regras/afinidade";
import { custoSugerido, hatsuVazio, lerHatsu } from "@/lib/regras/hatsu";
import { novoId } from "../loja";
import { semAcento } from "../md";
import { formulaLegivel } from "../tabelas";
import { AreaTexto, Botao, Campo, Entrada, Interruptor, Selecao, Selo } from "../ui";
import { Hexagono } from "./publicas";

// Campos de texto livres por tipo de ficha (guardados em ficha.extra).
export const EXTRAS = {
  npc: [
    ["idade", "Idade"],
    ["genero", "Gênero"],
    ["licenca", "Licença Hunter"],
    ["objetivo", "Objetivo"],
    ["idiomas", "Idiomas conhecidos"],
  ],
  fera: [
    ["tamanho", "Tamanho"],
    ["habitat", "Habitat"],
    ["comportamento", "Comportamento"],
  ],
  // Mesmos campos da aba Personagem da planilha.
  jogador: [
    ["jogador", "Jogador"],
    ["idade", "Idade"],
    ["genero", "Gênero"],
    ["licenca", "Licença Hunter"],
    ["objetivo", "Objetivo"],
    ["idiomas", "Idiomas conhecidos"],
  ],
};

export const SECOES_DA_FOLHA = [
  ["fl-info", "Informações"],
  ["fl-orcamento", "Orçamento"],
  ["fl-pericias", "Perícias"],
  ["fl-nen", "Nen"],
  ["fl-hatsu", "Hatsu"],
  ["fl-habilidades", "Habilidades"],
  ["fl-notas", "Notas"],
];

const DENSO = "lg:h-9 lg:text-sm";

function Valor({ v }) {
  if (v === null || v === undefined) return <span className="text-apagado">—</span>;
  if (typeof v === "object") return v.valor === null ? <span className="text-erro" title={v.erro}>erro</span> : <>{v.valor}</>;
  return <>{v}</>;
}

/** Seção da folha: título curto em caixa alta, como na planilha. */
export function Bloco({ id, titulo, acoes, children, className = "" }) {
  return (
    <section id={id} className={`scroll-mt-36 rounded-xl border border-borda bg-superficie ${className}`}>
      <header className="flex min-h-11 flex-wrap items-center gap-2 border-b border-borda px-4 py-2">
        <h2 className="mr-auto text-xs font-semibold uppercase tracking-wider text-suave">{titulo}</h2>
        {acoes}
      </header>
      <div className="p-4">{children}</div>
    </section>
  );
}

/** Índice das seções, para pular direto no computador. */
export function IndiceDaFolha({ mostrarHatsu = true }) {
  const ir = (id) => document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
  return (
    <nav aria-label="Seções da ficha" className="flex gap-1 overflow-x-auto text-sm">
      {SECOES_DA_FOLHA.filter(([id]) => mostrarHatsu || id !== "fl-hatsu").map(([id, rotulo]) => (
        <button key={id} type="button" onClick={() => ir(id)} className="whitespace-nowrap rounded-md px-2.5 py-1 text-suave hover:bg-superficie-2 hover:text-texto">
          {rotulo}
        </button>
      ))}
    </nav>
  );
}

// ---------------------------------------------------------------------------
// Informações + atributos
// ---------------------------------------------------------------------------

function Informacoes({ f, d, r, mudar, modo }) {
  const extras = EXTRAS[modo === "modelo" ? "jogador" : f.tipo] ?? EXTRAS.npc;
  const extra = (chave) => f.extra?.[chave] ?? "";
  const mudarExtra = (chave, v) => mudar({ extra: { ...f.extra, [chave]: v } });
  const largos = new Set(["objetivo", "idiomas", "comportamento", "habitat"]);
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <Campo id="fi-nome" rotulo="Nome" className="sm:col-span-2">
        <Entrada id="fi-nome" valor={f.nome} aoMudar={(v) => mudar({ nome: v })} className={DENSO} />
      </Campo>
      {modo === "npc" && (
        <>
          <Campo id="fi-tipo" rotulo="Tipo de ficha">
            <Selecao id="fi-tipo" valor={f.tipo} aoMudar={(v) => mudar({ tipo: v })} opcoes={[{ valor: "npc", rotulo: "NPC" }, { valor: "fera", rotulo: "Fera" }]} className={DENSO} />
          </Campo>
          <Campo id="fi-nivel" rotulo="Nível de ameaça">
            <Selecao id="fi-nivel" valor={f.nivel_ameaca ?? ""} aoMudar={(v) => mudar({ nivel_ameaca: v || null })} vazio="—" opcoes={(r.gerador?.niveis ?? []).map((n) => ({ valor: n.id, rotulo: n.nome }))} className={DENSO} />
          </Campo>
        </>
      )}
      {extras.filter(([k]) => k === "jogador").map(([k, rotulo]) => (
        <Campo key={k} id={`fx-${k}`} rotulo={rotulo} className="sm:col-span-2">
          <Entrada id={`fx-${k}`} valor={extra(k)} aoMudar={(v) => mudarExtra(k, v)} className={DENSO} />
        </Campo>
      ))}
      <Campo id="fi-origem" rotulo="Origem">
        <Selecao id="fi-origem" valor={f.origem_id ?? ""} aoMudar={(v) => mudar({ origem_id: v || null })} vazio="Sem origem" opcoes={r.origens.map((o) => ({ valor: o.id, rotulo: o.nome }))} className={DENSO} />
      </Campo>
      <Campo id="fi-nen" rotulo="Tipo de Nen">
        <Selecao id="fi-nen" valor={f.tipo_nen_id ?? ""} aoMudar={(v) => mudar({ tipo_nen_id: v || null })} vazio={f.nao_desperto ? "não desperto" : "—"} disabled={f.nao_desperto} opcoes={r.tipos_nen.map((t) => ({ valor: t.id, rotulo: t.nome }))} className={DENSO} />
      </Campo>
      <div className="sm:col-span-2">
        <Interruptor id="fi-desperto" marcado={!f.nao_desperto} aoMudar={(v) => mudar({ nao_desperto: !v })} rotulo="Despertou o Nen" />
        {f.nao_desperto && <span className="ml-3 text-xs text-suave">Não desperto: Nen 0, sem Aura e +{r.criacao.nao_desperto_bonus_pericia} pontos de perícia.</span>}
      </div>
      {extras.filter(([k]) => k !== "jogador").map(([k, rotulo]) => (
        <Campo key={k} id={`fx-${k}`} rotulo={rotulo} className={largos.has(k) ? "sm:col-span-2" : ""}>
          <Entrada id={`fx-${k}`} valor={extra(k)} aoMudar={(v) => mudarExtra(k, v)} className={DENSO} placeholder={k === "idiomas" ? "Língua nativa: … · Outras: …" : ""} />
        </Campo>
      ))}
      {modo === "npc" && (
        <Campo id="fi-tags" rotulo="Tags" dica="Separadas por vírgula" className="sm:col-span-2">
          <Entrada id="fi-tags" valor={f.tags.join(", ")} aoMudar={(v) => mudar({ tags: v.split(",").map((t) => t.trim()).filter(Boolean) })} className={DENSO} />
        </Campo>
      )}
      <div className="sm:col-span-2">
        <p className="text-sm font-medium text-suave">Perícias da origem</p>
        <p className="mt-1 text-sm">
          {d.origem ? (
            d.origem.pericias.map((id) => r.pericias.find((p) => p.id === id)?.nome ?? id).join(" · ") + ` (+${r.criacao.bonus_origem} em cada)`
          ) : (
            <span className="text-apagado">Escolha a origem.</span>
          )}
        </p>
      </div>
    </div>
  );
}

function TabelaAtributos({ d, r, atual, setAtual }) {
  const formulas = new Map(r.formulas.atributos.map((x) => [x.id, x]));
  const comAtual = !!setAtual;
  return (
    <div className="tabela-rolagem">
      <table className="tabela">
        <thead>
          <tr>
            <th>Atributo</th>
            <th className="num">Máx.</th>
            {comAtual && <th className="num">Atual</th>}
            <th className="hidden md:table-cell">Cálculo</th>
            <th className="hidden lg:table-cell">Se zerar</th>
          </tr>
        </thead>
        <tbody>
          {d.atributos.map((a) => {
            const fx = formulas.get(a.id);
            return (
              <tr key={a.id}>
                <td className="whitespace-nowrap font-medium">{a.nome}</td>
                <td className="num text-xl font-semibold">{a.valor === null ? <span className="text-erro" title={a.erro}>erro</span> : a.valor}</td>
                {comAtual && (
                  <td className="num">
                    <label className="sr-only" htmlFor={`at-${a.id}`}>{a.nome} atual</label>
                    <input
                      id={`at-${a.id}`}
                      type="number"
                      value={atual?.[a.id] ?? ""}
                      placeholder={a.valor ?? ""}
                      onChange={(e) => setAtual({ ...atual, [a.id]: e.currentTarget.value === "" ? undefined : Number(e.currentTarget.value) })}
                      className="h-8 w-16 rounded-md border border-borda bg-superficie-2 px-2 text-right tabular-nums outline-none focus:border-aura"
                    />
                  </td>
                )}
                <td className="hidden text-sm text-suave md:table-cell">
                  {fx ? formulaLegivel(fx.expressao, r) : ""}
                  {a.nota ? <span className="text-apagado"> · {a.nota}</span> : null}
                </td>
                <td className="hidden text-sm text-suave lg:table-cell">{a.se_zerar && a.se_zerar !== "—" ? a.se_zerar : "—"}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

export function LinhaDeDano({ d, r }) {
  const bonus = d.atributos.find((a) => a.id === "bonus_dano")?.valor ?? 0;
  return (
    <p className="text-sm text-suave">
      <span className="text-apagado">Dano: </span>
      {r.dano_base.map((x, i) => (
        <span key={x.id}>
          {i > 0 && " · "}
          <span className="whitespace-nowrap">
            {x.nome} <span className="text-texto">{x.dado}{x.soma_bonus_dano && bonus ? `+${bonus}` : ""}</span>
          </span>
        </span>
      ))}
    </p>
  );
}

// ---------------------------------------------------------------------------
// Orçamento de criação
// ---------------------------------------------------------------------------

export function OrcamentoDaFolha({ c, tipo }) {
  const tile = (rotulo, gastos, total, extra, excedeu) => (
    <div className="rounded-lg bg-superficie-2 px-3 py-2">
      <div className="text-xs text-suave">{rotulo}</div>
      <div className="mt-0.5 tabular-nums">
        <strong className={`text-lg ${excedeu ? "text-pendente" : ""}`}>{gastos}</strong>
        {total !== null && <span className="text-suave"> / {total}</span>}
      </div>
      {extra && <div className="text-xs text-apagado">{extra}</div>}
    </div>
  );
  const hg = c.habilidades_gerais;
  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-2 md:grid-cols-3 xl:grid-cols-5">
        {tile("Pontos de perícia", c.pericias.gastos, c.pericias.total, `restam ${c.pericias.restam} · máx. ${c.pericias.maximo}/perícia`, c.pericias.restam < 0)}
        {tile("Pontos de Nen", c.nen.gastos, c.nen.total, `restam ${c.nen.restam} · máx. ${c.nen.maximo}/técnica`, c.nen.restam < 0)}
        {tile("Técnicas avançadas", c.avancadas.liberadas, c.avancadas.limite, "liberadas / limite", c.avancadas.liberadas > c.avancadas.limite)}
        {tile("Habilidades de Hatsu", c.hatsu.criadas, c.hatsu.limite, "criadas / limite", c.hatsu.criadas > c.hatsu.limite)}
        {tile("Habilidades gerais", hg.escolhidas, hg.limite, hg.limite === null ? "o mestre define o limite" : "escolhidas / limite", hg.limite !== null && hg.escolhidas > hg.limite)}
      </div>
      {c.avisos.length > 0 ? (
        <ul className="grid gap-1 md:grid-cols-2">
          {c.avisos.map((a, i) => (
            <li key={i} className={`rounded-md px-2 py-1 text-sm ${c.bloqueia ? "bg-erro-fundo text-erro" : "bg-pendente/10 text-pendente"}`}>
              {a.mensagem}
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-salvo">Verificação: OK, dentro do padrão de criação.</p>
      )}
      <p className="text-xs text-apagado">
        {tipo === "jogador"
          ? "Em ficha de jogador, qualquer aviso aqui impede salvar."
          : "Informativo: para NPC e fera o orçamento nunca impede salvar."}
      </p>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Perícias: duas colunas de tabelas, como a planilha
// ---------------------------------------------------------------------------

/** Divide os grupos em duas colunas com número parecido de linhas, sem mudar a ordem. */
function dividirGrupos(grupos) {
  const tam = grupos.map((g) => g.pericias.length + 1);
  const total = tam.reduce((s, n) => s + n, 0);
  let melhor = 1;
  let dif = Infinity;
  let soma = 0;
  for (let k = 1; k < grupos.length; k++) {
    soma += tam[k - 1];
    const dk = Math.abs(total - 2 * soma);
    if (dk < dif) {
      dif = dk;
      melhor = k;
    }
  }
  return [grupos.slice(0, melhor), grupos.slice(melhor)];
}

/** Setas mudam de 5 em 5 (Shift: de 1 em 1); Enter desce para a próxima perícia. */
function teclasDePonto(e, atual, definir, grupo) {
  if (e.key === "ArrowUp" || e.key === "ArrowDown") {
    e.preventDefault();
    const passo = e.shiftKey ? 1 : 5;
    definir(atual + (e.key === "ArrowUp" ? passo : -passo));
  } else if (e.key === "Enter") {
    e.preventDefault();
    const todos = [...document.querySelectorAll(`input[data-ponto="${grupo}"]`)];
    const i = todos.indexOf(e.currentTarget);
    todos[(i + (e.shiftKey ? -1 : 1) + todos.length) % todos.length]?.focus();
  }
}

function TabelaDePericias({ grupos, definir, maximo }) {
  return (
    <table className="tabela densa">
      <thead>
        <tr>
          <th>Perícia</th>
          <th className="num hidden sm:table-cell">Base</th>
          <th className="num hidden sm:table-cell">Origem</th>
          <th className="num">Comprados</th>
          <th className="num">Total</th>
          <th className="num hidden sm:table-cell" title="Difícil">½</th>
          <th className="num hidden sm:table-cell" title="Extremo">⅕</th>
        </tr>
      </thead>
      <tbody>
        {grupos.map((g) => [
          <tr key={g.id}>
            <td colSpan={7} className="pt-3! text-xs font-semibold uppercase tracking-wider text-suave">{g.nome}</td>
          </tr>,
          ...g.pericias.map((p) => (
            <tr key={p.id} className={p.comprados > 0 || p.origem > 0 ? "" : "text-suave"}>
              <td className="whitespace-normal!">
                <label htmlFor={`pt-${p.id}`}>{p.nome}</label>
              </td>
              <td className="num hidden sm:table-cell">{p.base}</td>
              <td className={`num hidden sm:table-cell ${p.origem ? "text-aura" : "text-apagado"}`}>{p.origem ? `+${p.origem}` : "0"}</td>
              <td className="num py-1!">
                <input
                  id={`pt-${p.id}`}
                  data-ponto="pericia"
                  type="number"
                  inputMode="numeric"
                  min="0"
                  value={p.comprados || ""}
                  placeholder="0"
                  onChange={(e) => definir(p.id, e.currentTarget.value)}
                  onKeyDown={(e) => teclasDePonto(e, p.comprados, (v) => definir(p.id, v), "pericia")}
                  className="h-8 w-16 rounded-md border border-borda bg-superficie-2 px-2 text-right tabular-nums text-texto outline-none focus:border-aura"
                />
              </td>
              <td className={`num font-semibold ${p.total > maximo ? "text-pendente" : "text-texto"}`} title={p.total > maximo ? `acima do máximo de ${maximo}` : undefined}>
                {p.total}
              </td>
              <td className="num hidden sm:table-cell"><Valor v={p.dificil} /></td>
              <td className="num hidden sm:table-cell"><Valor v={p.extremo} /></td>
            </tr>
          )),
        ])}
      </tbody>
    </table>
  );
}

function FolhaPericias({ f, d, r, mudar }) {
  const definir = (id, valor) => {
    const n = Math.max(0, Math.floor(Number(valor) || 0));
    const pericias = { ...f.pericias };
    if (n > 0) pericias[id] = n;
    else delete pericias[id];
    mudar({ pericias });
  };
  const [esq, dir] = dividirGrupos(d.grupos);
  const maximo = r.criacao.maximo_por_pericia;
  return (
    <>
      <div className="grid items-start gap-x-8 gap-y-2 xl:grid-cols-2">
        <TabelaDePericias grupos={esq} definir={definir} maximo={maximo} />
        <TabelaDePericias grupos={dir} definir={definir} maximo={maximo} />
      </div>
      {d.orfaos.pericias.length > 0 && (
        <div className="mt-4 rounded-lg border border-pendente/40 px-3 py-2">
          <p className="text-sm font-medium text-pendente">Pontos órfãos (perícias que saíram do sistema)</p>
          {d.orfaos.pericias.map((o) => (
            <div key={o.id} className="flex items-center gap-3 py-1 text-sm">
              <span className="mr-auto">{o.nome ?? o.id}: {o.pontos} ponto(s) guardados</span>
              <Botao pequeno variante="fantasma" onClick={() => definir(o.id, 0)}>Devolver ao orçamento</Botao>
            </div>
          ))}
        </div>
      )}
    </>
  );
}

// ---------------------------------------------------------------------------
// Nen: tipo, técnicas e Janken
// ---------------------------------------------------------------------------

function FolhaNen({ f, d, r, mudar }) {
  const definir = (id, valor) => {
    const pn = { ...f.pericias_nen };
    pn[id] = Math.max(0, Math.floor(Number(valor) || 0));
    mudar({ pericias_nen: pn });
  };
  const liberar = (id, sim) => {
    const pn = { ...f.pericias_nen };
    if (sim) pn[id] = pn[id] ?? 0;
    else delete pn[id];
    mudar({ pericias_nen: pn });
  };
  const nomeMao = (id) => r.janken.abordagens.find((a) => a.id === id)?.nome ?? id;
  const tipo = d.tipo_nen;
  return (
    <div className="grid gap-6 xl:grid-cols-[17rem_minmax(0,1fr)_16rem]">
      <div className="space-y-3">
        <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-3 gap-y-1.5 text-sm">
          <dt className="text-suave">Tipo de Nen</dt>
          <dd className="font-medium">{!d.desperto ? "não desperto" : (tipo?.nome ?? "—")}</dd>
          <dt className="text-suave">Mão natural</dt>
          <dd>{tipo ? nomeMao(tipo.mao_natural) : "—"}</dd>
          <dt className="text-suave">Estilo</dt>
          <dd>{tipo ? <><strong>{tipo.estilo.nome}</strong>: <span className="text-suave">{tipo.estilo.efeito}</span></> : "—"}</dd>
        </dl>
        {d.desperto && (
          <div className="rounded-lg border border-borda bg-superficie-2/40 p-2">
            <Hexagono r={r} tipoId={f.tipo_nen_id ?? undefined} aoEscolher={(id) => mudar({ tipo_nen_id: id })} compacto />
            <p className="text-center text-xs text-apagado">Clique numa categoria para escolher o tipo.</p>
          </div>
        )}
      </div>
      <div className="min-w-0">
        {!d.desperto && <p className="mb-2 text-sm text-suave">Não desperto: todas as técnicas ficam em 0.</p>}
        <div className="tabela-rolagem">
          <table className={`tabela densa ${d.desperto ? "" : "opacity-60"}`}>
            <thead>
              <tr>
                <th>Técnica</th>
                <th className="hidden sm:table-cell">Tipo</th>
                <th>Liberada</th>
                <th className="num hidden sm:table-cell">Início</th>
                <th className="num">Comprados</th>
                <th className="num">Valor</th>
                <th className="num hidden sm:table-cell">½</th>
                <th className="num hidden sm:table-cell">⅕</th>
              </tr>
            </thead>
            <tbody>
              {d.tecnicas.map((t) => (
                <tr key={t.id} className={t.liberada ? "" : "text-suave"}>
                  <td className="whitespace-normal!">
                    <label htmlFor={`nen-${t.id}`}>{t.nome}</label>
                    {t.custo && <span className="block text-xs text-apagado">{t.custo}</span>}
                  </td>
                  <td className="hidden sm:table-cell">{t.categoria === "basica" ? "Básica" : "Avançada"}</td>
                  <td>
                    {t.categoria === "basica" ? (
                      "Sim"
                    ) : (
                      <label className="inline-flex cursor-pointer items-center gap-2">
                        <input type="checkbox" disabled={!d.desperto} checked={t.liberada} onChange={(e) => liberar(t.id, e.currentTarget.checked)} className="size-4 accent-[var(--color-aura)]" />
                        <span className="text-sm">{t.liberada ? "Sim" : "Não"}</span>
                      </label>
                    )}
                  </td>
                  <td className="num hidden sm:table-cell">{t.inicio}</td>
                  <td className="num py-1!">
                    {t.liberada && d.desperto ? (
                      <input
                        id={`nen-${t.id}`}
                        data-ponto="nen"
                        type="number"
                        min="0"
                        value={t.comprados || ""}
                        placeholder="0"
                        onChange={(e) => definir(t.id, e.currentTarget.value)}
                        onKeyDown={(e) => teclasDePonto(e, t.comprados, (v) => definir(t.id, v), "nen")}
                        className="h-8 w-16 rounded-md border border-borda bg-superficie-2 px-2 text-right tabular-nums text-texto outline-none focus:border-aura"
                      />
                    ) : (
                      <span className="text-apagado">—</span>
                    )}
                  </td>
                  <td className="num font-semibold text-texto">{t.valor ?? <span className="font-normal text-apagado">bloqueada</span>}</td>
                  <td className="num hidden sm:table-cell"><Valor v={t.dificil} /></td>
                  <td className="num hidden sm:table-cell"><Valor v={t.extremo} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      <aside className="rounded-lg border border-borda bg-superficie-2/40 p-3 text-sm">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-suave">Janken</h3>
        <p className="mt-2">{r.janken.abordagens.map((a) => `${a.nome} vence ${nomeMao(a.vence)}`).join(" · ")}</p>
        <ul className="mt-3 space-y-2">
          {r.janken.abordagens.map((a) => (
            <li key={a.id}>
              <strong>{a.nome}</strong>
              <span className="text-suave">: {a.descricao}</span>
              <span className="block text-xs text-apagado">
                {r.tipos_nen.filter((t) => t.mao_natural === a.id).map((t) => `${t.nome} (${t.estilo.nome})`).join(" e ")}
              </span>
            </li>
          ))}
        </ul>
        <p className="mt-3 text-xs text-apagado">Só entra em jogo quando um personagem jogador está envolvido.</p>
      </aside>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Hatsu
// ---------------------------------------------------------------------------

export function EditorHatsu({ f, r, mudar }) {
  const lista = (f.hatsu ?? []).map(lerHatsu);
  const salvarLista = (nova) => mudar({ hatsu: nova });
  const mudarItem = (i, campo, valor) => salvarLista(lista.map((h, j) => (j === i ? { ...h, [campo]: valor } : h)));
  const periciasOp = r.pericias.filter((p) => p.ativa).map((p) => ({ valor: p.id, rotulo: p.nome }));
  return (
    <div className="space-y-4">
      <div className="grid gap-4 2xl:grid-cols-2">
        {lista.map((h, i) => {
          const c = custoSugerido(h, f.tipo_nen_id, r);
          const pref = `hz-${h.id}`;
          return (
            <fieldset key={h.id} className="min-w-0 rounded-xl border border-aura/25 bg-aura-fundo/20 p-4">
              <legend className="px-1 text-sm font-medium">Hatsu {i + 1}</legend>
              <div className="grid gap-3 sm:grid-cols-2">
                <Campo id={`${pref}-nome`} rotulo="Habilidade">
                  <Entrada id={`${pref}-nome`} valor={h.nome} aoMudar={(v) => mudarItem(i, "nome", v)} className={DENSO} />
                </Campo>
                <Campo id={`${pref}-teste`} rotulo="Teste (perícia)">
                  <Selecao id={`${pref}-teste`} valor={h.teste} aoMudar={(v) => mudarItem(i, "teste", v)} vazio="—" opcoes={periciasOp} className={DENSO} />
                </Campo>
              </div>
              <div className="mt-3">
                <span className="block text-sm font-medium text-suave">Características (tipo)</span>
                <div className="mt-1 flex flex-wrap gap-1.5">
                  {r.hatsu.caracteristicas.map((car) => {
                    const af = f.tipo_nen_id ? afinidade(r, f.tipo_nen_id, car.categoria_id) : null;
                    const ativo = h.caracteristicas.includes(car.id);
                    return (
                      <button
                        key={car.id}
                        type="button"
                        aria-pressed={ativo}
                        title={car.descricao}
                        onClick={() => mudarItem(i, "caracteristicas", ativo ? h.caracteristicas.filter((x) => x !== car.id) : [...h.caracteristicas, car.id])}
                        className={`min-h-8 rounded-full border px-3 text-sm ${ativo ? "border-aura bg-aura-fundo text-aura" : af === 0 ? "border-erro/40 text-erro/80" : "border-borda text-suave hover:text-texto"}`}
                      >
                        {car.nome}
                        {af !== null && <span className="ml-1 text-xs opacity-80">{af}%</span>}
                      </button>
                    );
                  })}
                </div>
              </div>
              <div className="mt-3 grid gap-3 sm:grid-cols-4">
                <Campo id={`${pref}-mao`} rotulo="Mão">
                  <Selecao id={`${pref}-mao`} valor={h.mao} aoMudar={(v) => mudarItem(i, "mao", v)} vazio="—" opcoes={r.janken.abordagens.map((a) => ({ valor: a.id, rotulo: a.nome }))} className={DENSO} />
                </Campo>
                <Campo id={`${pref}-grau`} rotulo="Grau">
                  <Selecao id={`${pref}-grau`} valor={h.grau} aoMudar={(v) => mudarItem(i, "grau", v)} vazio="—" opcoes={r.hatsu.graus.map((g) => ({ valor: g.id, rotulo: `${g.nome} (${g.custo_pa} PA)` }))} className={DENSO} />
                </Campo>
                <Campo id={`${pref}-cond`} rotulo="Condição">
                  <Selecao id={`${pref}-cond`} valor={h.condicao} aoMudar={(v) => mudarItem(i, "condicao", v)} vazio="nenhuma" opcoes={r.hatsu.condicoes.map((x) => ({ valor: x.id, rotulo: `${x.nome} (−${x.reducao_pa})` }))} className={DENSO} />
                </Campo>
                <Campo id={`${pref}-custo`} rotulo="Custo PA">
                  <Entrada id={`${pref}-custo`} tipo="number" valor={h.custo_pa ?? ""} placeholder={c.custo ?? ""} aoMudar={(v) => mudarItem(i, "custo_pa", v === "" ? null : v)} className={DENSO} />
                </Campo>
              </div>
              {(c.acima_do_teto || c.proibida) && (
                <p className="mt-2 text-sm text-pendente">
                  {c.proibida ? "Uma das características é proibida para este tipo de Nen." : "O grau passa do teto que a afinidade permite."}
                </p>
              )}
              {c.custo !== null && (
                <p className="mt-2 text-xs text-suave">
                  Sugerido: grau {c.grau_pa}{c.acrescimo ? ` + afinidade ${c.afinidade}% (+${c.acrescimo})` : ""}{c.reducao ? ` − condição ${c.reducao}` : ""} = {c.custo} PA (mínimo {r.hatsu.custo_minimo}). O custo final é seu.
                </p>
              )}
              <div className="mt-3 grid gap-3 lg:grid-cols-3">
                <Campo id={`${pref}-efeito`} rotulo="Efeito">
                  <AreaTexto id={`${pref}-efeito`} linhas={3} valor={h.efeito} aoMudar={(v) => mudarItem(i, "efeito", v)} className="lg:text-sm" />
                </Campo>
                <Campo id={`${pref}-fora`} rotulo="Fora de combate">
                  <AreaTexto id={`${pref}-fora`} linhas={3} valor={h.fora_de_combate} aoMudar={(v) => mudarItem(i, "fora_de_combate", v)} className="lg:text-sm" />
                </Campo>
                <Campo id={`${pref}-jur`} rotulo="Condições / Juramento">
                  <AreaTexto id={`${pref}-jur`} linhas={3} valor={h.condicoes_texto} aoMudar={(v) => mudarItem(i, "condicoes_texto", v)} className="lg:text-sm" />
                </Campo>
              </div>
              <div className="mt-3 text-right">
                <Botao pequeno variante="perigo" onClick={() => salvarLista(lista.filter((_, j) => j !== i))}>Remover este Hatsu</Botao>
              </div>
            </fieldset>
          );
        })}
      </div>
      <Botao onClick={() => salvarLista([...lista, hatsuVazio(novoId())])}>Adicionar habilidade de Hatsu</Botao>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Habilidades gerais: escolhidas (tabela da planilha) + catálogo
// ---------------------------------------------------------------------------

export function FolhaHabilidades({ f, d, r, mudar }) {
  const [busca, setBusca] = useState("");
  const [categoria, setCategoria] = useState("");
  const [soCumpre, setSoCumpre] = useState(false);
  const categorias = [...new Set(r.habilidades.map((h) => h.categoria))];
  const escolhidas = new Set(f.habilidades);
  const alternar = (id) => mudar({ habilidades: escolhidas.has(id) ? f.habilidades.filter((x) => x !== id) : [...f.habilidades, id] });
  const nomes = new Map([...r.pericias.map((p) => [p.id, p.nome]), ...r.pericias_nen.map((t) => [t.id, t.nome])]);
  const cumpre = (h) => h.requisitos.every((q) => (d.variaveis[q.pericia_id] ?? 0) >= q.minimo);
  const lista = r.habilidades
    .filter((h) => !categoria || h.categoria === categoria)
    .filter((h) => !soCumpre || cumpre(h))
    .filter((h) => !busca || semAcento(h.nome + " " + h.efeito).includes(semAcento(busca)));

  return (
    <div className="grid gap-6 xl:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
      <div className="min-w-0">
        <h3 className="text-sm font-medium">Minhas habilidades</h3>
        {d.habilidades.length === 0 && d.orfaos.habilidades.length === 0 ? (
          <p className="mt-2 rounded-lg border border-dashed border-borda px-3 py-6 text-center text-sm text-suave">Nenhuma escolhida. Marque no catálogo ao lado.</p>
        ) : (
          <div className="tabela-rolagem mt-1">
            <table className="tabela">
              <thead>
                <tr>
                  <th className="num">#</th>
                  <th>Habilidade</th>
                  <th className="hidden md:table-cell">Categoria</th>
                  <th>Requisito</th>
                  <th>Custo</th>
                  <th className="hidden 2xl:table-cell">Efeito</th>
                  <th><span className="sr-only">Ações</span></th>
                </tr>
              </thead>
              <tbody>
                {d.habilidades.map((h, i) => (
                  <tr key={h.id}>
                    <td className="num text-suave">{i + 1}</td>
                    <td className="font-medium" title={h.efeito}>{h.nome}</td>
                    <td className="hidden text-suave md:table-cell">{h.categoria}</td>
                    <td>
                      {h.requisitos.map((q) => (
                        <span key={q.pericia_id} className={`mr-1 inline-block rounded-md px-1.5 text-xs ${q.ok ? "bg-salvo/10 text-salvo" : "bg-pendente/10 text-pendente"}`}>
                          {q.nome} {q.minimo}
                        </span>
                      ))}
                    </td>
                    <td className="whitespace-nowrap text-sm">{h.custo}</td>
                    <td className="hidden text-sm text-suave 2xl:table-cell">{h.efeito}</td>
                    <td className="text-right">
                      <button type="button" onClick={() => alternar(h.id)} className="rounded-md px-2 py-1 text-sm text-suave hover:bg-superficie-2 hover:text-erro" aria-label={`Tirar ${h.nome}`}>
                        ×
                      </button>
                    </td>
                  </tr>
                ))}
                {d.orfaos.habilidades.map((id) => (
                  <tr key={id}>
                    <td />
                    <td colSpan={5} className="text-sm text-erro">“{id}” não existe mais no sistema.</td>
                    <td className="text-right">
                      <button type="button" onClick={() => alternar(id)} className="rounded-md px-2 py-1 text-sm text-suave hover:text-erro" aria-label={`Tirar ${id}`}>×</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
      <div className="min-w-0">
        <h3 className="text-sm font-medium">Catálogo</h3>
        <div className="mt-1 grid gap-2 sm:grid-cols-[minmax(0,1fr)_11rem]">
          <label htmlFor="hab-busca" className="sr-only">Buscar habilidade</label>
          <input id="hab-busca" type="search" value={busca} onChange={(e) => setBusca(e.currentTarget.value)} placeholder="Buscar por nome ou efeito" className="h-9 rounded-lg border border-borda bg-superficie-2 px-3 text-sm outline-none focus:border-aura" />
          <label htmlFor="hab-cat" className="sr-only">Categoria</label>
          <select id="hab-cat" value={categoria} onChange={(e) => setCategoria(e.currentTarget.value)} className="h-9 rounded-lg border border-borda bg-superficie-2 px-2 text-sm outline-none focus:border-aura">
            <option value="">Todas as categorias</option>
            {categorias.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>
        <label className="mt-2 inline-flex cursor-pointer items-center gap-2 text-sm text-suave">
          <input type="checkbox" checked={soCumpre} onChange={(e) => setSoCumpre(e.currentTarget.checked)} className="size-4 accent-[var(--color-aura)]" />
          Só as que a ficha já cumpre
        </label>
        <ul className="mt-2 max-h-[30rem] space-y-1 overflow-y-auto pr-1">
          {lista.map((h) => (
            <li key={h.id}>
              <label className={`flex cursor-pointer gap-3 rounded-lg border px-3 py-2 ${escolhidas.has(h.id) ? "border-aura/50 bg-aura-fundo/40" : "border-borda hover:border-borda-forte"}`}>
                <input type="checkbox" checked={escolhidas.has(h.id)} onChange={() => alternar(h.id)} className="mt-1 size-4 flex-none accent-[var(--color-aura)]" />
                <span className="min-w-0">
                  <span className="font-medium">{h.nome}</span>
                  <span className="ml-2 text-xs text-suave">{h.categoria} · {h.custo}</span>
                  <span className="mt-1 flex flex-wrap gap-1">
                    {h.requisitos.map((q) => {
                      const atual = d.variaveis[q.pericia_id] ?? 0;
                      return (
                        <span key={q.pericia_id} className={`rounded-md px-1.5 text-xs ${atual >= q.minimo ? "bg-salvo/10 text-salvo" : "bg-pendente/10 text-pendente"}`}>
                          {nomes.get(q.pericia_id)} {q.minimo} ({atual})
                        </span>
                      );
                    })}
                  </span>
                  <span className="mt-1 block text-sm text-suave">{h.efeito}</span>
                </span>
              </label>
            </li>
          ))}
          {lista.length === 0 && <li className="px-3 py-4 text-sm text-suave">Nenhuma habilidade com esses filtros.</li>}
        </ul>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// A folha inteira
// ---------------------------------------------------------------------------

/**
 * modo "npc": edição de NPC e fera (salva). modo "modelo": a ficha de jogador
 * da planilha, para ver a disposição (não salva no banco).
 */
export function FolhaFicha({ f, d, c, r, mudar, modo = "npc", atual, setAtual, notas }) {
  const tipoOrcamento = modo === "modelo" ? "jogador" : f.tipo;
  return (
    <div className="space-y-5">
      <div className="grid gap-5 xl:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
        <Bloco id="fl-info" titulo="Informações pessoais">
          <Informacoes f={f} d={d} r={r} mudar={mudar} modo={modo} />
        </Bloco>
        <Bloco id="fl-atributos" titulo="Atributos" acoes={setAtual && <span className="text-xs text-apagado">Atual: anote durante o jogo quanto resta</span>}>
          <TabelaAtributos d={d} r={r} atual={atual} setAtual={setAtual} />
          <div className="mt-3 space-y-1">
            <LinhaDeDano d={d} r={r} />
            {d.tipo_nen && d.desperto && (
              <p className="text-sm text-suave">
                <span className="text-apagado">Janken: </span>mão natural <span className="text-texto">{r.janken.abordagens.find((a) => a.id === d.tipo_nen.mao_natural)?.nome}</span>
                {" · "}estilo <span className="text-texto">{d.tipo_nen.estilo.nome}</span>
              </p>
            )}
          </div>
        </Bloco>
      </div>

      <Bloco id="fl-orcamento" titulo="Orçamento de criação">
        <OrcamentoDaFolha c={c} tipo={tipoOrcamento} />
      </Bloco>

      <Bloco
        id="fl-pericias"
        titulo="Perícias"
        acoes={<span className="hidden text-xs text-apagado md:inline">Setas: ±5 · Shift+setas: ±1 · Enter: próxima perícia · ½ Difícil · ⅕ Extremo</span>}
      >
        <FolhaPericias f={f} d={d} r={r} mudar={mudar} />
      </Bloco>

      <Bloco id="fl-nen" titulo="Nen · técnicas, tipo e Janken">
        <FolhaNen f={f} d={d} r={r} mudar={mudar} />
      </Bloco>

      {d.desperto && (
        <Bloco id="fl-hatsu" titulo={modo === "modelo" ? "Hatsu · criado pelo mestre" : "Hatsu"} acoes={<Selo>{c.hatsu.criadas} / {c.hatsu.limite}</Selo>}>
          <EditorHatsu f={f} r={r} mudar={mudar} />
        </Bloco>
      )}

      <Bloco id="fl-habilidades" titulo="Habilidades gerais" acoes={<span className="text-xs text-apagado">Sem Nen: pagam em PE e ação, nunca em PA</span>}>
        <FolhaHabilidades f={f} d={d} r={r} mudar={mudar} />
      </Bloco>

      <Bloco id="fl-notas" titulo={modo === "modelo" ? "Anotações" : "Notas"}>
        {notas ?? <AreaTexto id="fi-notas" linhas={5} valor={f.notas} aoMudar={(v) => mudar({ notas: v })} aria-label="Notas" />}
      </Bloco>
    </div>
  );
}
