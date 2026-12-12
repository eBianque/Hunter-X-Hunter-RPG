"use client";

// Editor do sistema: edita uma cópia do ruleset ativo, mostra o impacto nas
// fichas antes de aplicar e grava como NOVA revisão (nunca altera a antiga).
import { useEffect, useMemo, useState } from "react";
import { derive } from "@/lib/regras/derive";
import { validarFormula } from "@/lib/regras/formula";
import { validarRuleset, variaveisDeAtributo, variaveisPorPericia } from "@/lib/regras/ruleset";
import { aplicarRevisao, docRulesetAtivo, rulesetAtivo, useLoja } from "../loja";
import { slugTexto } from "../md";
import { formulaLegivel } from "../tabelas";
import {
  Abas, AreaTexto, Botao, Campo, Entrada, Interruptor, Modal, Painel, Selecao, Selo, Titulo, Vazio, classeCampo, clonar, fmtData,
} from "../ui";

const ABAS = [
  { id: "pericias", rotulo: "Perícias" },
  { id: "nen", rotulo: "Perícias de Nen" },
  { id: "origens", rotulo: "Origens" },
  { id: "tipos", rotulo: "Tipos de Nen" },
  { id: "estados", rotulo: "Estados" },
  { id: "habilidades", rotulo: "Habilidades" },
  { id: "formulas", rotulo: "Fórmulas" },
  { id: "criacao", rotulo: "Criação" },
  { id: "gerador", rotulo: "Gerador" },
  { id: "revisoes", rotulo: "Revisões" },
];

const ABA_DO_CAMINHO = {
  grupos_pericia: "pericias", pericias: "pericias", pericias_nen: "nen", origens: "origens", tipos_nen: "tipos", categorias_nen: "tipos",
  afinidade: "tipos", janken: "tipos", estados: "estados", habilidades: "habilidades", formulas: "formulas", constantes: "formulas",
  criacao: "criacao", gerador: "gerador",
};

/** "origens.0.pericias.3" → "Origem Lutador de Arena". */
function rotuloDoCaminho(caminho, r) {
  const p = caminho.split(".");
  const item = (lista, i) => lista?.[Number(i)]?.nome ?? `#${Number(i) + 1}`;
  switch (p[0]) {
    case "pericias": return p[1] ? `Perícia ${item(r.pericias, p[1])}` : "Perícias";
    case "pericias_nen": return p[1] ? `Técnica ${item(r.pericias_nen, p[1])}` : "Técnicas de Nen";
    case "origens": return `Origem ${item(r.origens, p[1])}`;
    case "tipos_nen": return `Tipo ${item(r.tipos_nen, p[1])}`;
    case "habilidades": return `Habilidade ${item(r.habilidades, p[1])}`;
    case "estados": return `Estado ${item(r.estados, p[1])}`;
    case "formulas": return p[1] === "atributos" ? `Fórmula ${item(r.formulas?.atributos, p[2])}` : `Fórmula ${p[1]}`;
    case "gerador": return p[1] === "focos" ? `Gerador, foco ${item(r.gerador?.focos, p[2])}` : p[1] === "niveis" ? `Gerador, nível ${item(r.gerador?.niveis, p[2])}` : "Gerador";
    case "criacao": return `Criação, ${p[1] ?? ""}`;
    default: return caminho || "Ruleset";
  }
}

// ---------------------------------------------------------------------------
// Diferenças legíveis entre duas revisões
// ---------------------------------------------------------------------------

const LISTAS = [
  [["grupos_pericia"], "Grupo de perícias"], [["pericias"], "Perícia"], [["pericias_nen"], "Técnica de Nen"], [["origens"], "Origem"],
  [["categorias_nen"], "Categoria do hexágono"], [["tipos_nen"], "Tipo de Nen"], [["janken", "abordagens"], "Abordagem"], [["estados"], "Estado"],
  [["condicoes_cena"], "Condição de cena"], [["habilidades"], "Habilidade"], [["hatsu", "caracteristicas"], "Característica de Hatsu"],
  [["hatsu", "graus"], "Grau de Hatsu"], [["hatsu", "condicoes"], "Condição de Hatsu"], [["dano_base"], "Dano base"],
  [["formulas", "atributos"], "Fórmula"], [["gerador", "niveis"], "Nível de ameaça"], [["gerador", "focos"], "Foco do gerador"],
];
const OBJETOS = [
  [["criacao"], "Criação"], [["formulas", "dificil"], "Fórmula do Difícil"], [["formulas", "extremo"], "Fórmula do Extremo"],
  [["afinidade"], "Afinidade"], [["constantes"], "Constantes"], [["hatsu", "afinidade_custo"], "Custo por afinidade"],
];
const CAMPOS = {
  expressao: "expressão", arredondamento: "arredondamento", se_zerar: "se zerar", grupo_id: "grupo", mao_natural: "mão natural",
  categoria_id: "categoria", o_que_e: "o que é", em_regra: "em regra", como_sai: "como sai", o_que_muda: "o que muda",
  quando_falha: "quando falha", inicio: "início", pericias: "perícias", custo_pa: "custo em PA", reducao_pa: "redução em PA",
  descricao: "descrição", efeito: "efeito", requisitos: "requisitos", soma_bonus_dano: "soma bônus de dano", pesos: "pesos",
  pontos_pericia: "pontos de perícia", maximo_por_pericia: "máximo por perícia", maximo_aplica_a: "o máximo vale para",
  bonus_origem: "bônus de origem", pontos_nen: "pontos de Nen", nen_so_basicas: "Nen só nas básicas",
  maximo_por_tecnica: "máximo por técnica", tecnicas_avancadas: "técnicas avançadas", habilidades_hatsu: "habilidades de Hatsu",
  habilidades_gerais: "habilidades gerais", nao_desperto_bonus_pericia: "pontos extras do não desperto", grau_hatsu: "grau do Hatsu",
  por_distancia: "afinidade por distância", provisorio: "provisório", peso_base: "peso base", peso_origem: "peso da origem",
};
const campo = (k) => CAMPOS[k] ?? k.replace(/_/g, " ");
const pegar = (o, caminho) => caminho.reduce((x, k) => x?.[k], o);
const curto = (s) => (s.length > 90 ? s.slice(0, 87) + "…" : s);

export function diferencas(a, b) {
  const nomes = new Map([...(b.pericias ?? []), ...(a.pericias ?? []), ...(b.pericias_nen ?? [])].map((p) => [p.id, p.nome]));
  const fmt = (v) => {
    if (Array.isArray(v)) return v.map((x) => (typeof x === "object" ? (x.pericia_id ? `${nomes.get(x.pericia_id) ?? x.pericia_id} ${x.minimo}` : JSON.stringify(x)) : nomes.get(x) ?? x)).join(", ") || "nada";
    if (v && typeof v === "object") return Object.entries(v).map(([k, x]) => `${nomes.get(k) ?? k} ${x}`).join(", ") || "nada";
    if (typeof v === "boolean") return v ? "sim" : "não";
    if (v === null || v === undefined || v === "") return "—";
    return String(v);
  };
  const out = [];
  for (const [caminho, rotulo] of LISTAS) {
    const la = pegar(a, caminho) ?? [];
    const lb = pegar(b, caminho) ?? [];
    const ma = new Map(la.map((x) => [x.id, x]));
    const mb = new Map(lb.map((x) => [x.id, x]));
    for (const [id, x] of mb) if (!ma.has(id)) out.push(`${rotulo} adicionada: ${x.nome ?? id}`);
    for (const [id, x] of ma) if (!mb.has(id)) out.push(`${rotulo} removida: ${x.nome ?? id}`);
    for (const [id, xb] of mb) {
      const xa = ma.get(id);
      if (!xa) continue;
      for (const k of new Set([...Object.keys(xa), ...Object.keys(xb)])) {
        if (JSON.stringify(xa[k]) !== JSON.stringify(xb[k])) {
          out.push(curto(`${rotulo} ${xb.nome ?? id}: ${campo(k)} ${fmt(xa[k])} → ${fmt(xb[k])}`));
        }
      }
    }
  }
  for (const [caminho, rotulo] of OBJETOS) {
    const oa = pegar(a, caminho) ?? {};
    const ob = pegar(b, caminho) ?? {};
    if (Array.isArray(oa) || Array.isArray(ob)) {
      if (JSON.stringify(oa) !== JSON.stringify(ob)) out.push(`${rotulo} alterado`);
      continue;
    }
    for (const k of new Set([...Object.keys(oa), ...Object.keys(ob)])) {
      if (JSON.stringify(oa[k]) !== JSON.stringify(ob[k])) out.push(curto(`${rotulo}: ${campo(k)} ${fmt(oa[k])} → ${fmt(ob[k])}`));
    }
  }
  for (const k of ["provisorio", "peso_base", "peso_origem", "passo"]) {
    if (JSON.stringify(a.gerador?.[k]) !== JSON.stringify(b.gerador?.[k])) out.push(`Gerador: ${campo(k)} ${fmt(a.gerador?.[k])} → ${fmt(b.gerador?.[k])}`);
  }
  return out;
}

// ---------------------------------------------------------------------------
// Impacto nas fichas
// ---------------------------------------------------------------------------

function calcularImpacto(antes, depois, fichas) {
  const afetadas = [];
  for (const f of fichas) {
    const a = derive(f, antes);
    const b = derive(f, depois);
    const mud = [];
    for (const at of b.atributos) {
      const x = a.atributos.find((y) => y.id === at.id);
      if (!x || x.valor !== at.valor) mud.push({ rotulo: at.nome, antes: x?.valor ?? "—", depois: at.valor ?? "erro" });
    }
    for (const p of b.pericias) {
      const x = a.pericias.find((y) => y.id === p.id);
      if (!x) mud.push({ rotulo: p.nome, antes: "—", depois: p.total });
      else if (x.total !== p.total) mud.push({ rotulo: p.nome, antes: x.total, depois: p.total });
    }
    for (const p of a.pericias) if (!b.pericias.some((y) => y.id === p.id)) mud.push({ rotulo: p.nome, antes: p.total, depois: "saiu" });
    for (const t of b.tecnicas) {
      const x = a.tecnicas.find((y) => y.id === t.id);
      if (x && x.valor !== t.valor) mud.push({ rotulo: t.nome, antes: x.valor ?? "—", depois: t.valor ?? "—" });
    }
    const novosOrfaos = b.orfaos.pericias.filter((o) => !a.orfaos.pericias.some((x) => x.id === o.id));
    const perdeuRequisito = b.habilidades.filter((h) => !h.cumpre && a.habilidades.find((x) => x.id === h.id)?.cumpre);
    const sumiu = b.orfaos.habilidades.filter((id) => !a.orfaos.habilidades.includes(id));
    if (mud.length || novosOrfaos.length || perdeuRequisito.length || sumiu.length) afetadas.push({ f, mud, novosOrfaos, perdeuRequisito, sumiu });
  }
  return afetadas;
}

function TelaImpacto({ antes, depoisDados, fichas, notaInicial, aoFechar, aoAplicado }) {
  const v = useMemo(() => validarRuleset(depoisDados), [depoisDados]);
  const [nota, setNota] = useState(notaInicial ?? "");
  const [estadoAplicar, setEstadoAplicar] = useState({ estado: "ocioso" });
  const difs = useMemo(() => diferencas(antes, depoisDados), [antes, depoisDados]);
  const afetadas = useMemo(() => (v.ok ? calcularImpacto(antes, v.ruleset, fichas) : []), [v, fichas]);
  const proxima = Math.max(0, ...useLoja().rulesets.map((r) => r.versao)) + 1;
  const amostras = (afetadas.length ? afetadas.map((x) => x.f) : fichas).slice(0, 3);

  const aplicar = async () => {
    setEstadoAplicar({ estado: "salvando" });
    try {
      await aplicarRevisao(depoisDados, nota.trim() || difs[0] || "Revisão sem nota");
      setEstadoAplicar({ estado: "salvo" });
      aoAplicado();
    } catch (e) {
      setEstadoAplicar({ estado: "erro", erro: e.message });
    }
  };

  return (
    <Modal titulo="Impacto antes de aplicar" aberto aoFechar={aoFechar} largura="max-w-4xl">
      {!v.ok ? (
        <div>
          <p className="text-erro">O ruleset tem {v.erros.length} erro(s). Corrija antes de aplicar:</p>
          <ul className="mt-2 max-h-72 space-y-1 overflow-y-auto text-sm">
            {v.erros.map((e, i) => (
              <li key={i} className="rounded-md bg-erro-fundo px-2 py-1 text-erro">{rotuloDoCaminho(e.caminho, depoisDados)}: {e.mensagem}</li>
            ))}
          </ul>
          <div className="mt-4 text-right"><Botao onClick={aoFechar}>Voltar ao editor</Botao></div>
        </div>
      ) : (
        <div className="space-y-5">
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="rounded-lg bg-superficie-2 px-3 py-2">
              <div className="text-3xl font-semibold tabular-nums">{afetadas.length}</div>
              <div className="text-sm text-suave">de {fichas.length} fichas mudam</div>
            </div>
            <div className="rounded-lg bg-superficie-2 px-3 py-2">
              <div className={`text-3xl font-semibold tabular-nums ${afetadas.some((x) => x.novosOrfaos.length) ? "text-pendente" : ""}`}>{afetadas.filter((x) => x.novosOrfaos.length).length}</div>
              <div className="text-sm text-suave">ficam com pontos órfãos</div>
            </div>
            <div className="rounded-lg bg-superficie-2 px-3 py-2">
              <div className={`text-3xl font-semibold tabular-nums ${afetadas.some((x) => x.perdeuRequisito.length) ? "text-pendente" : ""}`}>{afetadas.filter((x) => x.perdeuRequisito.length || x.sumiu.length).length}</div>
              <div className="text-sm text-suave">perdem requisito de habilidade</div>
            </div>
          </div>

          <div>
            <h3 className="font-medium">O que muda no sistema</h3>
            {difs.length === 0 ? <p className="text-sm text-suave">Nada mudou.</p> : (
              <ul className="mt-1 max-h-40 list-disc space-y-0.5 overflow-y-auto pl-5 text-sm">{difs.map((d, i) => <li key={i}>{d}</li>)}</ul>
            )}
          </div>

          {afetadas.some((x) => x.novosOrfaos.length || x.perdeuRequisito.length || x.sumiu.length) && (
            <div>
              <h3 className="font-medium">Para resolver depois em Auditoria</h3>
              <ul className="mt-1 space-y-1 text-sm">
                {afetadas.flatMap((x) => [
                  ...x.novosOrfaos.map((o) => <li key={`${x.f.id}-o-${o.id}`} className="text-pendente">{x.f.nome}: {o.pontos} ponto(s) em “{o.nome ?? o.id}” ficam órfãos (não são apagados)</li>),
                  ...x.perdeuRequisito.map((h) => <li key={`${x.f.id}-h-${h.id}`} className="text-pendente">{x.f.nome}: deixa de cumprir o requisito de {h.nome}</li>),
                  ...x.sumiu.map((id) => <li key={`${x.f.id}-s-${id}`} className="text-pendente">{x.f.nome}: a habilidade “{id}” deixa de existir</li>),
                ])}
              </ul>
            </div>
          )}

          <div>
            <h3 className="font-medium">Antes e depois em {amostras.length} ficha(s) de amostra</h3>
            <div className="mt-2 grid gap-3 md:grid-cols-3">
              {amostras.map((f) => {
                const a = derive(f, antes);
                const b = derive(f, v.ruleset);
                const mud = afetadas.find((x) => x.f.id === f.id)?.mud ?? [];
                return (
                  <div key={f.id} className="rounded-lg border border-borda p-3 text-sm">
                    <div className="font-medium">{f.nome}</div>
                    <table className="mt-2 w-full">
                      <tbody>
                        {b.atributos.map((at) => {
                          const x = a.atributos.find((y) => y.id === at.id);
                          const mudou = x?.valor !== at.valor;
                          return (
                            <tr key={at.id} className={mudou ? "text-pendente" : "text-suave"}>
                              <td className="py-0.5">{at.nome.replace(/\s*\(.*\)$/, "")}</td>
                              <td className="text-right tabular-nums">{x?.valor ?? "—"}</td>
                              <td className="w-6 text-center">→</td>
                              <td className="text-right font-semibold tabular-nums">{at.valor ?? "erro"}</td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                    {mud.filter((m) => !b.atributos.some((at) => at.nome === m.rotulo)).slice(0, 6).map((m) => (
                      <div key={m.rotulo} className="mt-1 flex justify-between text-pendente"><span>{m.rotulo}</span><span className="tabular-nums">{m.antes} → {m.depois}</span></div>
                    ))}
                  </div>
                );
              })}
            </div>
          </div>

          <Campo id="rev-nota" rotulo="Nota da revisão" dica="Aparece na lista de revisões.">
            <AreaTexto id="rev-nota" linhas={2} valor={nota} aoMudar={setNota} placeholder={difs[0] ?? ""} />
          </Campo>
          {estadoAplicar.estado === "erro" && <p role="alert" className="text-sm text-erro">Não aplicou: {estadoAplicar.erro}</p>}
          <div className="flex flex-wrap justify-end gap-2">
            <Botao onClick={aoFechar}>Voltar ao editor</Botao>
            <Botao variante="primario" onClick={aplicar} disabled={estadoAplicar.estado === "salvando" || difs.length === 0}>
              {estadoAplicar.estado === "salvando" ? "Aplicando…" : `Aplicar como versão ${proxima}`}
            </Botao>
          </div>
        </div>
      )}
    </Modal>
  );
}

// ---------------------------------------------------------------------------
// Peças de edição
// ---------------------------------------------------------------------------

const idUnico = (base, existentes) => {
  let id = slugTexto(base).replace(/-/g, "_").replace(/^(\d)/, "x$1") || "item";
  let n = 2;
  const raiz = id;
  while (existentes.includes(id)) id = `${raiz}_${n++}`;
  return id;
};

function CampoInline({ id, valor, aoMudar, tipo = "text", className = "", rotulo, ...resto }) {
  return (
    <>
      <label htmlFor={id} className="sr-only">{rotulo}</label>
      <input
        id={id}
        type={tipo}
        value={valor ?? ""}
        onChange={(e) => aoMudar(tipo === "number" ? Number(e.currentTarget.value) : e.currentTarget.value)}
        className={`h-10 rounded-md border border-borda bg-superficie-2 px-2 text-base outline-none focus:border-aura ${className}`}
        {...resto}
      />
    </>
  );
}

function IdFixo({ id }) {
  return <code className="truncate text-xs text-apagado" title="id estável: não muda ao renomear">{id}</code>;
}

function AbaPericias({ r, set }) {
  const [novo, setNovo] = useState({ nome: "", grupo_id: r.grupos_pericia[0]?.id ?? "", base: 10 });
  return (
    <div className="space-y-6">
      <p className="text-sm text-suave">Renomear não quebra ficha (o id fica). Desativar ou remover guarda os pontos das fichas como órfãos, que aparecem em Auditoria.</p>
      {r.grupos_pericia.map((g, gi) => (
        <fieldset key={g.id} className="rounded-xl border border-borda p-3">
          <legend className="px-1">
            <CampoInline id={`grp-${g.id}`} rotulo="Nome do grupo" valor={g.nome} aoMudar={(v) => set((x) => { x.grupos_pericia[gi].nome = v; })} className="font-medium" />
          </legend>
          <div className="space-y-1">
            {r.pericias.map((p, i) => p.grupo_id !== g.id ? null : (
              <div key={p.id} className={`grid grid-cols-[minmax(0,1fr)_4.5rem_auto_auto] items-center gap-2 sm:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_4.5rem_auto_auto] ${p.ativa ? "" : "opacity-60"}`}>
                <div className="min-w-0">
                  <CampoInline id={`per-nome-${p.id}`} rotulo={`Nome de ${p.nome}`} valor={p.nome} aoMudar={(v) => set((x) => { x.pericias[i].nome = v; })} className="w-full" />
                  <IdFixo id={p.id} />
                </div>
                <div className="hidden sm:block">
                  <label htmlFor={`per-grupo-${p.id}`} className="sr-only">Grupo</label>
                  <select id={`per-grupo-${p.id}`} value={p.grupo_id} onChange={(e) => { const v = e.currentTarget.value; set((x) => { x.pericias[i].grupo_id = v; }); }} className={`${classeCampo} h-10`}>
                    {r.grupos_pericia.map((gg) => <option key={gg.id} value={gg.id}>{gg.nome}</option>)}
                  </select>
                </div>
                <CampoInline id={`per-base-${p.id}`} rotulo={`Base de ${p.nome}`} tipo="number" min="0" valor={p.base} aoMudar={(v) => set((x) => { x.pericias[i].base = Math.max(0, Math.floor(v || 0)); })} className="w-full text-right tabular-nums" />
                <label className="flex min-h-10 items-center gap-1 text-sm text-suave">
                  <input type="checkbox" checked={p.ativa} onChange={(e) => { const v = e.currentTarget.checked; set((x) => { x.pericias[i].ativa = v; }); }} className="size-5 accent-[var(--color-aura)]" />
                  ativa
                </label>
                <Botao pequeno variante="fantasma" aria-label={`Remover ${p.nome}`} onClick={() => set((x) => { x.pericias.splice(i, 1); })}>×</Botao>
              </div>
            ))}
          </div>
        </fieldset>
      ))}
      <Painel titulo="Nova perícia">
        <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_6rem_auto] sm:items-end">
          <Campo id="np-nome" rotulo="Nome"><Entrada id="np-nome" valor={novo.nome} aoMudar={(v) => setNovo({ ...novo, nome: v })} /></Campo>
          <Campo id="np-grupo" rotulo="Grupo"><Selecao id="np-grupo" valor={novo.grupo_id} aoMudar={(v) => setNovo({ ...novo, grupo_id: v })} opcoes={r.grupos_pericia.map((g) => ({ valor: g.id, rotulo: g.nome }))} /></Campo>
          <Campo id="np-base" rotulo="Base"><Entrada id="np-base" tipo="number" valor={novo.base} aoMudar={(v) => setNovo({ ...novo, base: Number(v) || 0 })} /></Campo>
          <Botao disabled={!novo.nome.trim()} onClick={() => {
            set((x) => { x.pericias.push({ id: idUnico(novo.nome, [...x.pericias.map((p) => p.id), ...x.pericias_nen.map((t) => t.id)]), nome: novo.nome.trim(), grupo_id: novo.grupo_id, base: novo.base, ativa: true }); });
            setNovo({ ...novo, nome: "" });
          }}>Adicionar</Botao>
        </div>
      </Painel>
    </div>
  );
}

function AbaNen({ r, set }) {
  return (
    <div className="space-y-2">
      {r.pericias_nen.map((t, i) => (
        <div key={t.id} className="grid grid-cols-2 items-center gap-2 rounded-lg border border-borda p-2 sm:grid-cols-[minmax(0,1fr)_9rem_5rem_minmax(0,1.3fr)_auto]">
          <div className="min-w-0"><CampoInline id={`tn-nome-${t.id}`} rotulo="Nome" valor={t.nome} aoMudar={(v) => set((x) => { x.pericias_nen[i].nome = v; })} className="w-full" /><IdFixo id={t.id} /></div>
          <div>
            <label htmlFor={`tn-cat-${t.id}`} className="sr-only">Categoria</label>
            <select id={`tn-cat-${t.id}`} value={t.categoria} onChange={(e) => { const v = e.currentTarget.value; set((x) => { x.pericias_nen[i].categoria = v; }); }} className={`${classeCampo} h-10`}>
              <option value="basica">básica</option>
              <option value="avancada">avançada</option>
            </select>
          </div>
          <CampoInline id={`tn-ini-${t.id}`} rotulo="Início" tipo="number" valor={t.inicio} aoMudar={(v) => set((x) => { x.pericias_nen[i].inicio = Math.max(0, Math.floor(v || 0)); })} className="w-full text-right" title="valor inicial" />
          <CampoInline id={`tn-custo-${t.id}`} rotulo="Custo" valor={t.custo} aoMudar={(v) => set((x) => { x.pericias_nen[i].custo = v; })} className="w-full" placeholder="custo" />
          <Botao pequeno variante="fantasma" aria-label={`Remover ${t.nome}`} onClick={() => set((x) => { x.pericias_nen.splice(i, 1); })}>×</Botao>
        </div>
      ))}
      <Botao onClick={() => set((x) => { x.pericias_nen.push({ id: idUnico("tecnica nova", [...x.pericias.map((p) => p.id), ...x.pericias_nen.map((t) => t.id)]), nome: "Técnica nova", categoria: "avancada", inicio: 5, custo: "" }); })}>Adicionar técnica</Botao>
    </div>
  );
}

function AbaOrigens({ r, set }) {
  const nomes = new Map(r.pericias.map((p) => [p.id, p.nome]));
  return (
    <div className="grid gap-3 md:grid-cols-2">
      {r.origens.map((o, i) => (
        <div key={o.id} className="rounded-xl border border-borda p-3">
          <div className="flex items-center gap-2">
            <CampoInline id={`or-${o.id}`} rotulo="Nome da origem" valor={o.nome} aoMudar={(v) => set((x) => { x.origens[i].nome = v; })} className="min-w-0 flex-1 font-medium" />
            <Selo cor={o.pericias.length === 8 ? "neutro" : "aviso"}>{o.pericias.length} perícias</Selo>
            <Botao pequeno variante="fantasma" aria-label={`Remover ${o.nome}`} onClick={() => set((x) => { x.origens.splice(i, 1); })}>×</Botao>
          </div>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {o.pericias.map((pid, j) => (
              <button key={pid} type="button" title="Tirar da origem" onClick={() => set((x) => { x.origens[i].pericias.splice(j, 1); })} className={`min-h-8 rounded-full border px-2.5 text-sm ${nomes.has(pid) ? "border-borda text-texto" : "border-erro/50 text-erro"}`}>
                {nomes.get(pid) ?? `${pid} (não existe)`} ×
              </button>
            ))}
          </div>
          <label htmlFor={`or-add-${o.id}`} className="sr-only">Adicionar perícia</label>
          <select id={`or-add-${o.id}`} value="" onChange={(e) => { const v = e.currentTarget.value; if (v) set((x) => { x.origens[i].pericias.push(v); }); }} className={`${classeCampo} mt-2 h-10`}>
            <option value="">Adicionar perícia…</option>
            {r.pericias.filter((p) => !o.pericias.includes(p.id)).map((p) => <option key={p.id} value={p.id}>{p.nome}</option>)}
          </select>
        </div>
      ))}
      <div><Botao onClick={() => set((x) => { x.origens.push({ id: idUnico("origem nova", x.origens.map((o) => o.id)), nome: "Origem nova", pericias: [] }); })}>Adicionar origem</Botao></div>
    </div>
  );
}

function AbaTipos({ r, set }) {
  return (
    <div className="space-y-5">
      <Painel titulo="Afinidade pelo hexágono">
        <p className="text-sm text-suave">Ordem do hexágono: {r.categorias_nen.map((c) => c.nome).join(" → ")} → volta.</p>
        <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {["Próprio tipo", "Vizinhos", "Dois passos", "Oposto"].map((rot, k) => (
            <Campo key={rot} id={`af-${k}`} rotulo={`${rot} (%)`}>
              <Entrada id={`af-${k}`} tipo="number" valor={r.afinidade.por_distancia[k]} aoMudar={(v) => set((x) => { x.afinidade.por_distancia[k] = Math.max(0, Math.min(100, Math.floor(Number(v) || 0))); })} />
            </Campo>
          ))}
        </div>
      </Painel>
      <div className="grid gap-3 md:grid-cols-2">
        {r.tipos_nen.map((t, i) => (
          <div key={t.id} className="space-y-2 rounded-xl border border-borda p-3">
            <div className="flex items-center gap-2"><CampoInline id={`tp-${t.id}`} rotulo="Nome do tipo" valor={t.nome} aoMudar={(v) => set((x) => { x.tipos_nen[i].nome = v; })} className="min-w-0 flex-1 font-medium" /><IdFixo id={t.id} /></div>
            <div className="grid grid-cols-2 gap-2">
              <Selecao id={`tp-cat-${t.id}`} aria-label="Categoria" valor={t.categoria_id} aoMudar={(v) => set((x) => { x.tipos_nen[i].categoria_id = v; })} opcoes={r.categorias_nen.map((c) => ({ valor: c.id, rotulo: c.nome }))} />
              <Selecao id={`tp-mao-${t.id}`} aria-label="Mão natural" valor={t.mao_natural} aoMudar={(v) => set((x) => { x.tipos_nen[i].mao_natural = v; })} opcoes={r.janken.abordagens.map((a) => ({ valor: a.id, rotulo: `Mão: ${a.nome}` }))} />
            </div>
            <CampoInline id={`tp-est-${t.id}`} rotulo="Nome do estilo" valor={t.estilo.nome} aoMudar={(v) => set((x) => { x.tipos_nen[i].estilo.nome = v; })} className="w-full" />
            <AreaTexto id={`tp-ef-${t.id}`} aria-label="Efeito do estilo" linhas={3} valor={t.estilo.efeito} aoMudar={(v) => set((x) => { x.tipos_nen[i].estilo.efeito = v; })} />
          </div>
        ))}
      </div>
    </div>
  );
}

function AbaEstados({ r, set }) {
  return (
    <div className="space-y-2">
      {r.estados.map((e, i) => (
        <details key={e.id} className="rounded-lg border border-borda px-3 py-2">
          <summary className="min-h-9 cursor-pointer py-1 font-medium">{e.nome}</summary>
          <div className="mt-2 grid gap-2 sm:grid-cols-2">
            <Campo id={`es-n-${e.id}`} rotulo="Nome"><Entrada id={`es-n-${e.id}`} valor={e.nome} aoMudar={(v) => set((x) => { x.estados[i].nome = v; })} /></Campo>
            {[["o_que_e", "O que é"], ["em_regra", "Em regra"], ["como_sai", "Como sai"]].map(([k, rot]) => (
              <Campo key={k} id={`es-${k}-${e.id}`} rotulo={rot}><AreaTexto id={`es-${k}-${e.id}`} linhas={2} valor={e[k]} aoMudar={(v) => set((x) => { x.estados[i][k] = v; })} /></Campo>
            ))}
          </div>
          <div className="mt-2 text-right"><Botao pequeno variante="perigo" onClick={() => set((x) => { x.estados.splice(i, 1); })}>Remover estado</Botao></div>
        </details>
      ))}
      <Botao onClick={() => set((x) => { x.estados.push({ id: idUnico("estado novo", x.estados.map((e) => e.id)), nome: "Estado novo", o_que_e: "", em_regra: "", como_sai: "" }); })}>Adicionar estado</Botao>
    </div>
  );
}

function AbaHabilidades({ r, set }) {
  const [busca, setBusca] = useState("");
  const opcoes = [...r.pericias.map((p) => ({ valor: p.id, rotulo: p.nome })), ...r.pericias_nen.map((t) => ({ valor: t.id, rotulo: `${t.nome} (Nen)` }))];
  return (
    <div className="space-y-2">
      <Campo id="hb-busca" rotulo="Buscar"><Entrada id="hb-busca" tipo="search" valor={busca} aoMudar={setBusca} /></Campo>
      {r.habilidades.map((h, i) => (busca && !h.nome.toLowerCase().includes(busca.toLowerCase()) ? null : (
        <details key={h.id} className="rounded-lg border border-borda px-3 py-2">
          <summary className="min-h-9 cursor-pointer py-1"><span className="font-medium">{h.nome}</span> <span className="text-sm text-suave">· {h.categoria} · {h.requisitos.map((q) => `${opcoes.find((o) => o.valor === q.pericia_id)?.rotulo ?? q.pericia_id} ${q.minimo}`).join(" e ")}</span></summary>
          <div className="mt-2 grid gap-2 sm:grid-cols-3">
            <Campo id={`hb-n-${h.id}`} rotulo="Nome"><Entrada id={`hb-n-${h.id}`} valor={h.nome} aoMudar={(v) => set((x) => { x.habilidades[i].nome = v; })} /></Campo>
            <Campo id={`hb-c-${h.id}`} rotulo="Categoria"><Entrada id={`hb-c-${h.id}`} valor={h.categoria} aoMudar={(v) => set((x) => { x.habilidades[i].categoria = v; })} /></Campo>
            <Campo id={`hb-cu-${h.id}`} rotulo="Custo"><Entrada id={`hb-cu-${h.id}`} valor={h.custo} aoMudar={(v) => set((x) => { x.habilidades[i].custo = v; })} /></Campo>
          </div>
          <div className="mt-2">
            <span className="text-sm font-medium text-suave">Requisitos</span>
            {h.requisitos.map((q, j) => (
              <div key={j} className="mt-1 flex items-center gap-2">
                <Selecao id={`hb-q-${h.id}-${j}`} aria-label="Perícia" valor={q.pericia_id} aoMudar={(v) => set((x) => { x.habilidades[i].requisitos[j].pericia_id = v; })} opcoes={opcoes} className="min-w-0 flex-1" />
                <CampoInline id={`hb-qm-${h.id}-${j}`} rotulo="Mínimo" tipo="number" valor={q.minimo} aoMudar={(v) => set((x) => { x.habilidades[i].requisitos[j].minimo = Math.max(0, Math.floor(v || 0)); })} className="w-20 text-right" />
                <Botao pequeno variante="fantasma" aria-label="Tirar requisito" onClick={() => set((x) => { x.habilidades[i].requisitos.splice(j, 1); })}>×</Botao>
              </div>
            ))}
            <Botao pequeno variante="fantasma" className="mt-1" onClick={() => set((x) => { x.habilidades[i].requisitos.push({ pericia_id: x.pericias[0].id, minimo: 50 }); })}>+ requisito</Botao>
          </div>
          <Campo id={`hb-e-${h.id}`} rotulo="Efeito" className="mt-2"><AreaTexto id={`hb-e-${h.id}`} linhas={3} valor={h.efeito} aoMudar={(v) => set((x) => { x.habilidades[i].efeito = v; })} /></Campo>
          <div className="mt-2 text-right"><Botao pequeno variante="perigo" onClick={() => set((x) => { x.habilidades.splice(i, 1); })}>Remover habilidade</Botao></div>
        </details>
      )))}
      <Botao onClick={() => set((x) => { x.habilidades.push({ id: idUnico("habilidade nova", x.habilidades.map((h) => h.id)), nome: "Habilidade nova", categoria: "Combate", requisitos: [{ pericia_id: x.pericias[0].id, minimo: 50 }], custo: "1 PE", efeito: "" }); })}>Adicionar habilidade</Botao>
    </div>
  );
}

function AbaFormulas({ r, set, amostras, base }) {
  const vars = variaveisDeAtributo(r);
  const varsPer = variaveisPorPericia(r);
  const resultados = (rs) => amostras.map((f) => derive(f, rs));
  const vBase = useMemo(() => validarRuleset(base), [base]);
  const antes = vBase.ok ? resultados(vBase.ruleset) : [];
  // Para a prévia, o ruleset em edição precisa estar inteiro válido; se não, cai para a fórmula isolada.
  const vAtual = useMemo(() => validarRuleset(r), [r]);
  const depois = vAtual.ok ? resultados(vAtual.ruleset) : null;
  return (
    <div className="space-y-5">
      <p className="text-sm text-suave">
        Variáveis: o total de cada perícia ativa e o valor de cada técnica de Nen pelo id ({[...vars].slice(0, 6).join(", ")}…), as constantes e <code>desperto</code> (1 ou 0). Funções: MIN, MAX, PISO, TETO, ARRED. Separe argumentos com “;”.
        Prévia ao vivo em: {amostras.map((f) => f.nome).join(", ") || "nenhuma ficha"}.
      </p>
      {r.formulas.atributos.map((f, i) => {
        const v = validarFormula(f.expressao, vars, r.constantes);
        return (
          <div key={f.id} className="rounded-xl border border-borda p-3">
            <div className="grid gap-2 sm:grid-cols-[minmax(0,12rem)_minmax(0,1fr)_9rem]">
              <CampoInline id={`fo-n-${f.id}`} rotulo="Nome" valor={f.nome} aoMudar={(x) => set((y) => { y.formulas.atributos[i].nome = x; })} className="w-full font-medium" />
              <CampoInline id={`fo-e-${f.id}`} rotulo={`Fórmula de ${f.nome}`} valor={f.expressao} aoMudar={(x) => set((y) => { y.formulas.atributos[i].expressao = x; })} className={`w-full font-mono ${v.ok ? "" : "border-erro"}`} spellcheck={false} />
              <Selecao id={`fo-a-${f.id}`} aria-label="Arredondamento" valor={f.arredondamento} aoMudar={(x) => set((y) => { y.formulas.atributos[i].arredondamento = x; })} opcoes={[{ valor: "baixo", rotulo: "para baixo" }, { valor: "cima", rotulo: "para cima" }, { valor: "proximo", rotulo: "mais próximo" }, { valor: "nenhum", rotulo: "sem arredondar" }]} />
            </div>
            {v.ok ? (
              <p className="mt-1 text-xs text-suave">{formulaLegivel(f.expressao, r)}</p>
            ) : (
              <p role="alert" className="mt-1 text-sm text-erro">{v.erros.map((e) => `${e.mensagem} (posição ${e.posicao + 1})`).join("; ")} · não dá para aplicar assim</p>
            )}
            <div className="mt-2 flex flex-wrap gap-2 text-sm">
              {amostras.map((am, k) => {
                const a = antes[k]?.atributos.find((x) => x.id === f.id)?.valor;
                const b = depois?.[k]?.atributos.find((x) => x.id === f.id);
                return (
                  <span key={am.id} className="rounded-md bg-superficie-2 px-2 py-1">
                    {am.nome}: {b ? (b.valor === null ? <span className="text-erro">{b.erro}</span> : a !== b.valor ? <><span className="text-apagado line-through">{a ?? "—"}</span> <strong className="text-pendente">{b.valor}</strong></> : <strong>{b.valor}</strong>) : <span className="text-apagado">—</span>}
                  </span>
                );
              })}
            </div>
            <div className="mt-2 grid gap-2 sm:grid-cols-2">
              <CampoInline id={`fo-z-${f.id}`} rotulo="Se zerar" valor={f.se_zerar} aoMudar={(x) => set((y) => { y.formulas.atributos[i].se_zerar = x; })} className="w-full" placeholder="se zerar" />
              <CampoInline id={`fo-no-${f.id}`} rotulo="Nota" valor={f.nota} aoMudar={(x) => set((y) => { y.formulas.atributos[i].nota = x; })} className="w-full" placeholder="nota" />
            </div>
          </div>
        );
      })}
      <div className="grid gap-3 md:grid-cols-2">
        {[["dificil", "Difícil"], ["extremo", "Extremo"]].map(([k, rot]) => {
          const v = validarFormula(r.formulas[k].expressao, varsPer, r.constantes);
          const exemplo = depois?.[0]?.pericias.find((p) => p.total >= 50) ?? depois?.[0]?.pericias[0];
          return (
            <div key={k} className="rounded-xl border border-borda p-3">
              <div className="font-medium">{rot} (por perícia; use <code>pericia</code>)</div>
              <div className="mt-2 flex gap-2">
                <CampoInline id={`fo-${k}`} rotulo={`Fórmula do ${rot}`} valor={r.formulas[k].expressao} aoMudar={(x) => set((y) => { y.formulas[k].expressao = x; })} className={`min-w-0 flex-1 font-mono ${v.ok ? "" : "border-erro"}`} />
                <Selecao id={`fo-${k}-a`} aria-label="Arredondamento" valor={r.formulas[k].arredondamento} aoMudar={(x) => set((y) => { y.formulas[k].arredondamento = x; })} opcoes={[{ valor: "baixo", rotulo: "baixo" }, { valor: "cima", rotulo: "cima" }, { valor: "proximo", rotulo: "próximo" }, { valor: "nenhum", rotulo: "nenhum" }]} className="w-28" />
              </div>
              {v.ok ? exemplo && <p className="mt-1 text-sm text-suave">{amostras[0]?.nome}: {exemplo.nome} {exemplo.total} → {exemplo[k].valor ?? exemplo[k].erro}</p> : <p role="alert" className="mt-1 text-sm text-erro">{v.erros.map((e) => e.mensagem).join("; ")}</p>}
            </div>
          );
        })}
      </div>
      <Painel titulo="Constantes">
        {Object.entries(r.constantes).length === 0 && <p className="text-sm text-suave">Nenhuma constante. Use para números que aparecem em várias fórmulas.</p>}
        {Object.entries(r.constantes).map(([k, val]) => (
          <div key={k} className="mt-1 flex items-center gap-2">
            <code className="min-w-0 flex-1">{k}</code>
            <CampoInline id={`ct-${k}`} rotulo={`Valor de ${k}`} tipo="number" valor={val} aoMudar={(x) => set((y) => { y.constantes[k] = Number(x) || 0; })} className="w-24 text-right" />
            <Botao pequeno variante="fantasma" aria-label={`Remover ${k}`} onClick={() => set((y) => { delete y.constantes[k]; })}>×</Botao>
          </div>
        ))}
        <Botao pequeno className="mt-2" onClick={() => set((y) => { y.constantes[idUnico("constante", Object.keys(y.constantes))] = 0; })}>Adicionar constante</Botao>
      </Painel>
    </div>
  );
}

function AbaCriacao({ r, set }) {
  const c = r.criacao;
  const num = (k, rot, dica) => (
    <Campo key={k} id={`cr-${k}`} rotulo={rot} dica={dica}>
      <Entrada id={`cr-${k}`} tipo="number" valor={c[k]} aoMudar={(v) => set((x) => { x.criacao[k] = Math.max(0, Math.floor(Number(v) || 0)); })} />
    </Campo>
  );
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {num("pontos_pericia", "Pontos de perícia")}
      {num("maximo_por_pericia", "Máximo por perícia")}
      <Campo id="cr-aplica" rotulo="O máximo vale para">
        <Selecao id="cr-aplica" valor={c.maximo_aplica_a} aoMudar={(v) => set((x) => { x.criacao.maximo_aplica_a = v; })} opcoes={[{ valor: "total", rotulo: "o total (base + origem + comprados)" }, { valor: "comprados", rotulo: "só os pontos comprados" }]} />
      </Campo>
      {num("bonus_origem", "Bônus de origem", "Somado em cada perícia da origem")}
      {num("pontos_nen", "Pontos de Nen")}
      <div className="flex items-end"><Interruptor id="cr-basicas" marcado={c.nen_so_basicas} aoMudar={(v) => set((x) => { x.criacao.nen_so_basicas = v; })} rotulo="Pontos de Nen só nas básicas" /></div>
      {num("maximo_por_tecnica", "Máximo por técnica de Nen")}
      {num("tecnicas_avancadas", "Técnicas avançadas liberadas")}
      {num("habilidades_hatsu", "Habilidades de Hatsu")}
      <Campo id="cr-gerais" rotulo="Habilidades gerais" dica="Vazio = decisão do mestre">
        <Entrada id="cr-gerais" tipo="number" valor={c.habilidades_gerais ?? ""} aoMudar={(v) => set((x) => { x.criacao.habilidades_gerais = v === "" ? null : Math.max(0, Math.floor(Number(v))); })} />
      </Campo>
      {num("nao_desperto_bonus_pericia", "Não desperto: pontos extras")}
      <p className="text-sm text-suave sm:col-span-2 lg:col-span-3">Estes números aparecem nas regras (página Sistema), mas o site não limita nem bloqueia a criação por eles: a ficha mostra só o contador de pontos gastos. O máximo por perícia e por técnica continua marcado na ficha e na auditoria.</p>
    </div>
  );
}

function AbaGerador({ r, set }) {
  const g = r.gerador;
  if (!g) {
    return <Vazio titulo="Sem tabela de gerador."><Botao className="mt-3" onClick={() => set((x) => { x.gerador = { provisorio: true, peso_base: 0.6, peso_origem: 2, passo: 5, niveis: [{ id: "nivel_1", nome: "Nível 1", pontos_pericia: x.criacao.pontos_pericia, maximo_por_pericia: x.criacao.maximo_por_pericia, pontos_nen: x.criacao.pontos_nen, maximo_por_tecnica: x.criacao.maximo_por_tecnica, tecnicas_avancadas: 0, grau_hatsu: x.hatsu.graus[0].id }], focos: [{ id: "luta", nome: "Luta", pesos: {} }] }; })}>Criar tabela</Botao></Vazio>;
  }
  const opcoesPeso = [...r.pericias.map((p) => ({ valor: p.id, rotulo: p.nome })), ...r.pericias_nen.map((t) => ({ valor: t.id, rotulo: `${t.nome} (Nen)` }))];
  const nomeDe = new Map(opcoesPeso.map((o) => [o.valor, o.rotulo]));
  const COLS = [["pontos_pericia", "Perícia"], ["maximo_por_pericia", "Máx./perícia"], ["pontos_nen", "Nen"], ["maximo_por_tecnica", "Máx./técnica"], ["tecnicas_avancadas", "Avançadas"]];
  return (
    <div className="space-y-5">
      <Interruptor id="ge-prov" marcado={g.provisorio} aoMudar={(v) => set((x) => { x.gerador.provisorio = v; })} rotulo="Valores provisórios (mostra aviso no gerador)" />
      <div className="grid gap-3 sm:grid-cols-3">
        {[["peso_base", "Peso de perícia fora do foco"], ["peso_origem", "Peso extra das perícias da origem"], ["passo", "Pontos por compra"]].map(([k, rot]) => (
          <Campo key={k} id={`ge-${k}`} rotulo={rot}><Entrada id={`ge-${k}`} tipo="number" step="0.1" valor={g[k]} aoMudar={(v) => set((x) => { x.gerador[k] = Number(v) || 0; })} /></Campo>
        ))}
      </div>
      <Painel titulo="Níveis de ameaça">
        <div className="tabela-rolagem">
          <table className="tabela densa">
            <thead><tr><th>Nome</th>{COLS.map(([, rot]) => <th key={rot} className="num">{rot}</th>)}<th>Grau do Hatsu</th><th /></tr></thead>
            <tbody>
              {g.niveis.map((n, i) => (
                <tr key={n.id}>
                  <td><CampoInline id={`gn-${n.id}`} rotulo="Nome do nível" valor={n.nome} aoMudar={(v) => set((x) => { x.gerador.niveis[i].nome = v; })} className="w-32" /></td>
                  {COLS.map(([k]) => <td key={k} className="num"><CampoInline id={`gn-${n.id}-${k}`} rotulo={k} tipo="number" valor={n[k]} aoMudar={(v) => set((x) => { x.gerador.niveis[i][k] = Math.max(0, Math.floor(v || 0)); })} className="w-20 text-right" /></td>)}
                  <td><Selecao id={`gn-${n.id}-grau`} aria-label="Grau" valor={n.grau_hatsu} aoMudar={(v) => set((x) => { x.gerador.niveis[i].grau_hatsu = v; })} opcoes={r.hatsu.graus.map((gr) => ({ valor: gr.id, rotulo: gr.nome }))} /></td>
                  <td><Botao pequeno variante="fantasma" aria-label="Remover nível" onClick={() => set((x) => { x.gerador.niveis.splice(i, 1); })}>×</Botao></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <Botao pequeno className="mt-2" onClick={() => set((x) => { const u = x.gerador.niveis.at(-1); x.gerador.niveis.push({ ...u, id: idUnico(`nivel ${x.gerador.niveis.length + 1}`, x.gerador.niveis.map((n) => n.id)), nome: `Nível ${x.gerador.niveis.length + 1}` }); })}>Adicionar nível</Botao>
      </Painel>
      <div className="grid gap-3 md:grid-cols-2">
        {g.focos.map((fo, i) => (
          <div key={fo.id} className="rounded-xl border border-borda p-3">
            <div className="flex items-center gap-2"><CampoInline id={`gf-${fo.id}`} rotulo="Nome do foco" valor={fo.nome} aoMudar={(v) => set((x) => { x.gerador.focos[i].nome = v; })} className="min-w-0 flex-1 font-medium" /><Botao pequeno variante="fantasma" aria-label="Remover foco" onClick={() => set((x) => { x.gerador.focos.splice(i, 1); })}>×</Botao></div>
            <div className="mt-2 space-y-1">
              {Object.entries(fo.pesos).map(([pid, peso]) => (
                <div key={pid} className="flex items-center gap-2 text-sm">
                  <span className={`min-w-0 flex-1 truncate ${nomeDe.has(pid) ? "" : "text-erro"}`}>{nomeDe.get(pid) ?? `${pid} (não existe)`}</span>
                  <CampoInline id={`gf-${fo.id}-${pid}`} rotulo={`Peso de ${pid}`} tipo="number" step="0.5" valor={peso} aoMudar={(v) => set((x) => { x.gerador.focos[i].pesos[pid] = Math.max(0, Number(v) || 0); })} className="w-20 text-right" />
                  <Botao pequeno variante="fantasma" aria-label="Tirar peso" onClick={() => set((x) => { delete x.gerador.focos[i].pesos[pid]; })}>×</Botao>
                </div>
              ))}
            </div>
            <label htmlFor={`gf-add-${fo.id}`} className="sr-only">Adicionar peso</label>
            <select id={`gf-add-${fo.id}`} value="" onChange={(e) => { const v = e.currentTarget.value; if (v) set((x) => { x.gerador.focos[i].pesos[v] = 1; }); }} className={`${classeCampo} mt-2 h-10`}>
              <option value="">Adicionar perícia ou técnica…</option>
              {opcoesPeso.filter((o) => !(o.valor in fo.pesos)).map((o) => <option key={o.valor} value={o.valor}>{o.rotulo}</option>)}
            </select>
          </div>
        ))}
      </div>
      <Botao onClick={() => set((x) => { x.gerador.focos.push({ id: idUnico("foco novo", x.gerador.focos.map((f) => f.id)), nome: "Foco novo", pesos: {} }); })}>Adicionar foco</Botao>
    </div>
  );
}

function AbaRevisoes({ aoReverter }) {
  const loja = useLoja();
  const [aberta, setAberta] = useState(null);
  const lista = [...loja.rulesets].sort((a, b) => b.versao - a.versao);
  return (
    <ol className="space-y-2">
      {lista.map((rv, i) => {
        const anterior = lista[i + 1];
        return (
          <li key={rv.id} className="rounded-xl border border-borda p-3">
            <div className="flex flex-wrap items-center gap-2">
              <strong>Versão {rv.versao}</strong>
              {rv.ativo && <Selo cor="aura">ativa</Selo>}
              <span className="text-sm text-suave">{fmtData(rv.criado_em)}</span>
              <div className="ml-auto flex gap-2">
                {anterior && <Botao pequeno variante="fantasma" onClick={() => setAberta(aberta === rv.id ? null : rv.id)}>{aberta === rv.id ? "Esconder" : "Diferenças"}</Botao>}
                {!rv.ativo && <Botao pequeno onClick={() => aoReverter(rv)}>Reverter para esta</Botao>}
              </div>
            </div>
            <p className="mt-1 text-sm">{rv.nota || <span className="text-suave">sem nota</span>}</p>
            {aberta === rv.id && anterior && (
              <ul className="mt-2 list-disc space-y-0.5 pl-5 text-sm text-suave">
                {diferencas(anterior.dados, rv.dados).map((d, k) => <li key={k}>{d}</li>)}
              </ul>
            )}
          </li>
        );
      })}
    </ol>
  );
}

// ---------------------------------------------------------------------------
// Página
// ---------------------------------------------------------------------------

export function EditorSistema() {
  const loja = useLoja();
  const base = docRulesetAtivo();
  const [rascunho, setRascunho] = useState(() => clonar(base?.dados ?? {}));
  const [aba, setAba] = useState("pericias");
  const [impacto, setImpacto] = useState(null);
  const [aviso, setAviso] = useState(null);
  const alterado = useMemo(() => JSON.stringify(rascunho) !== JSON.stringify(base?.dados), [rascunho, base]);

  useEffect(() => {
    if (!alterado && base) setRascunho(clonar(base.dados));
  }, [base?.id]);

  const set = (fn) =>
    setRascunho((anterior) => {
      const novo = clonar(anterior);
      fn(novo);
      return novo;
    });
  const v = useMemo(() => validarRuleset(rascunho), [rascunho]);
  const errosPorAba = {};
  if (!v.ok) for (const e of v.erros) { const a = ABA_DO_CAMINHO[e.caminho.split(".")[0]] ?? "pericias"; errosPorAba[a] = (errosPorAba[a] ?? 0) + 1; }
  const amostras = loja.fichas.slice(0, 3);

  if (!base) return <main className="mx-auto max-w-6xl px-4 py-8"><Vazio titulo="Nenhum ruleset carregado." /></main>;

  const r = rascunho;
  return (
    <main className="mx-auto w-full max-w-[1480px] px-4 py-8 pb-32 lg:px-8">
      <Titulo sub={`Editando uma cópia da versão ${base.versao}. Nada muda nas fichas até você revisar o impacto e aplicar.`}>Editor do sistema</Titulo>
      {aviso && <p role="status" className="mt-3 rounded-lg border border-salvo/40 bg-salvo/10 px-3 py-2 text-sm text-salvo">{aviso}</p>}
      <div className="mt-6">
        <Abas abas={ABAS.map((a) => ({ ...a, marca: errosPorAba[a.id] }))} atual={aba} aoTrocar={setAba} />
      </div>
      <div className="mt-5">
        {aba === "pericias" && <AbaPericias r={r} set={set} />}
        {aba === "nen" && <AbaNen r={r} set={set} />}
        {aba === "origens" && <AbaOrigens r={r} set={set} />}
        {aba === "tipos" && <AbaTipos r={r} set={set} />}
        {aba === "estados" && <AbaEstados r={r} set={set} />}
        {aba === "habilidades" && <AbaHabilidades r={r} set={set} />}
        {aba === "formulas" && <AbaFormulas r={r} set={set} amostras={amostras} base={base.dados} />}
        {aba === "criacao" && <AbaCriacao r={r} set={set} />}
        {aba === "gerador" && <AbaGerador r={r} set={set} />}
        {aba === "revisoes" && <AbaRevisoes aoReverter={(rv) => { setRascunho(clonar(rv.dados)); setImpacto({ nota: `Reverte para a versão ${rv.versao}` }); }} />}
      </div>

      {(alterado || !v.ok) && (
        <div className="fixed inset-x-0 bottom-0 z-30 border-t border-borda bg-superficie/95 backdrop-blur lg:left-60">
          <div className="mx-auto flex max-w-[1480px] flex-wrap items-center gap-3 px-4 py-3 lg:px-8">
            <span className="inline-flex items-center gap-2 text-sm">
              <span aria-hidden className="size-2 rounded-full bg-pendente" />
              {alterado ? `${diferencas(base.dados, rascunho).length} alteração(ões) não aplicada(s)` : "Sem alterações"}
              {!v.ok && <span className="text-erro">· {v.erros.length} erro(s)</span>}
            </span>
            <div className="ml-auto flex gap-2">
              <Botao pequeno onClick={() => setRascunho(clonar(base.dados))}>Descartar</Botao>
              <Botao pequeno variante="primario" onClick={() => setImpacto({ nota: "" })}>Revisar impacto e aplicar</Botao>
            </div>
          </div>
        </div>
      )}
      {impacto && (
        <TelaImpacto
          antes={rulesetAtivo().ruleset ?? base.dados}
          depoisDados={rascunho}
          fichas={loja.fichas}
          notaInicial={impacto.nota}
          aoFechar={() => setImpacto(null)}
          aoAplicado={() => { setImpacto(null); setAviso("Nova revisão aplicada. As fichas já usam a versão nova."); }}
        />
      )}
    </main>
  );
}
