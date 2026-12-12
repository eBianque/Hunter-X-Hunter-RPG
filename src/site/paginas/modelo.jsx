"use client";

// Modelo de ficha: a ficha de jogador da planilha, inteira e preenchível, para
// ver a disposição de tudo. Calcula ao vivo com o ruleset ativo e não grava no
// banco: o rascunho fica só neste navegador (localStorage).
import { useEffect, useMemo, useState } from "react";
import { verificarCriacao } from "@/lib/regras/criacao";
import { derive } from "@/lib/regras/derive";
import { ehMestre, novoId, rulesetAtivo, useLoja } from "../loja";
import exemplos from "../../../supabase/seed/exemplos.json";
import { AreaTexto, Botao, Confirmar, Titulo, Vazio, clonar } from "../ui";
import { abrirRascunho } from "./fichas";
import { FolhaFicha, IndiceDaFolha } from "./folha";

const CHAVE = "hxh-modelo-de-ficha";

function fichaEmBranco() {
  return {
    id: "modelo",
    tipo: "jogador",
    nome: "",
    origem_id: null,
    tipo_nen_id: null,
    nao_desperto: false,
    pericias: {},
    pericias_nen: {},
    habilidades: [],
    hatsu: [],
    extra: {},
    tags: [],
    notas: "",
  };
}

function ler() {
  try {
    const x = JSON.parse(localStorage.getItem(CHAVE) || "null");
    return x && typeof x === "object" && x.ficha ? x : null;
  } catch {
    return null;
  }
}

function guardar(ficha, atual) {
  try {
    localStorage.setItem(CHAVE, JSON.stringify({ ficha, atual }));
  } catch {
    /* sem localStorage: o rascunho dura só esta visita */
  }
}

const EXEMPLOS = exemplos.fichas.filter((f) => f.tipo === "npc");

export function ModeloFicha() {
  useLoja();
  const { ruleset: r } = rulesetAtivo();
  const salvo = useMemo(ler, []);
  const [f, setF] = useState(() => salvo?.ficha ?? fichaEmBranco());
  const [atual, setAtual] = useState(() => salvo?.atual ?? {});
  const [limpando, setLimpando] = useState(false);
  const [exemplo, setExemplo] = useState("");

  useEffect(() => guardar(f, atual), [f, atual]);

  const d = useMemo(() => (r ? derive(f, r) : null), [f, r]);
  const c = useMemo(() => (r && d ? verificarCriacao(f, r, d) : null), [f, r, d]);

  if (!r) return <main className="mx-auto max-w-6xl px-4 py-8"><Vazio titulo="O ruleset ativo tem erros; o modelo de ficha volta quando ele for corrigido." /></main>;

  const mudar = (parcial) => setF((atualF) => ({ ...atualF, ...parcial }));
  const carregarExemplo = (id) => {
    const ex = EXEMPLOS.find((x) => x.id === id);
    if (!ex) return;
    setF({ ...fichaEmBranco(), ...clonar(ex), id: "modelo", tipo: "jogador", tags: [], extra: { ...ex.extra } });
    setAtual({});
    setExemplo("");
  };
  const virarNpc = () => {
    const { jogador, ...extra } = f.extra ?? {};
    abrirRascunho({ ...clonar(f), id: novoId(), tipo: "npc", extra, tags: [], nivel_ameaca: null });
  };

  return (
    <main className="mx-auto w-full max-w-[1480px] px-4 py-8 lg:px-8">
      <Titulo
        sub="A ficha de jogador completa, na ordem da planilha. Os campos são o que se preenche; o resto é calculado na hora pelo ruleset ativo. Nada daqui vai para o banco: o rascunho fica só neste navegador."
        acoes={
          <>
            <label htmlFor="modelo-exemplo" className="sr-only">Carregar um exemplo</label>
            <select
              id="modelo-exemplo"
              value={exemplo}
              onChange={(e) => carregarExemplo(e.currentTarget.value)}
              className="h-11 rounded-lg border border-borda bg-superficie-2 px-3 text-sm text-texto"
            >
              <option value="">Carregar um exemplo…</option>
              {EXEMPLOS.map((x) => <option key={x.id} value={x.id}>{x.nome}</option>)}
            </select>
            <Botao onClick={() => setLimpando(true)}>Começar do zero</Botao>
            {ehMestre() && <Botao variante="primario" onClick={virarNpc}>Salvar como NPC</Botao>}
          </>
        }
      >
        Modelo de ficha
      </Titulo>

      <div className="sticky top-14 z-10 -mx-4 mt-5 border-b border-borda bg-fundo/95 px-4 py-2 backdrop-blur lg:-mx-8 lg:px-8">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
          <span className="font-semibold">{f.nome || "Personagem sem nome"}</span>
          <span className="flex gap-3 overflow-x-auto">
            {d.atributos.map((a) => (
              <span key={a.id} className="whitespace-nowrap">
                <span className="text-suave">{/\(([^)]+)\)\s*$/.exec(a.nome)?.[1] ?? a.nome} </span>
                <strong className="tabular-nums">{a.valor ?? "erro"}</strong>
              </span>
            ))}
          </span>
          <span className="whitespace-nowrap tabular-nums text-suave">
            Pontos gastos: perícia <strong className="text-texto">{c.pericias.gastos}</strong> · Nen <strong className="text-texto">{c.nen.gastos}</strong>
          </span>
          <div className="hidden lg:ml-auto lg:block">
            <IndiceDaFolha mostrarHatsu={d.desperto} />
          </div>
        </div>
      </div>

      <div className="mt-5">
        <FolhaFicha
          f={f}
          d={d}
          c={c}
          r={r}
          mudar={mudar}
          modo="modelo"
          atual={atual}
          setAtual={setAtual}
          notas={<AreaTexto id="modelo-notas" linhas={5} valor={f.notas} aoMudar={(v) => mudar({ notas: v })} aria-label="Anotações" placeholder="Equipamento, contatos, dinheiro, o que quiser anotar." />}
        />
      </div>

      <Confirmar
        aberto={limpando}
        titulo="Começar do zero?"
        texto="Apaga o que está preenchido neste modelo (só neste navegador)."
        rotulo="Limpar"
        perigo
        aoConfirmar={() => {
          setF(fichaEmBranco());
          setAtual({});
          setLimpando(false);
        }}
        aoFechar={() => setLimpando(false)}
      />
    </main>
  );
}
