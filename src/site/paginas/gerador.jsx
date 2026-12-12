"use client";

// Gerador rápido: pesos e níveis vêm da tabela `gerador` do ruleset.
import { useMemo, useState } from "react";
import { verificarCriacao } from "@/lib/regras/criacao";
import { derive } from "@/lib/regras/derive";
import { gerarNpc } from "@/lib/regras/gerador";
import { rulesetAtivo, useLoja } from "../loja";
import { Botao, Campo, Interruptor, Link, Painel, Selecao, Selo, Titulo, Vazio } from "../ui";
import { Atributos, Cabecalho, ContadorDeCriacao, Habilidades, Nen, Pericias, abrirRascunho } from "./fichas";

export function Gerador() {
  useLoja();
  const { ruleset: r } = rulesetAtivo();
  const g = r?.gerador;
  const [op, setOp] = useState(() => ({
    origem_id: "",
    nivel_id: g?.niveis[1]?.id ?? g?.niveis[0]?.id ?? "",
    desperto: true,
    tipo_nen_id: "",
    foco_id: g?.focos[0]?.id ?? "",
    semente: Math.floor(Math.random() * 1e9),
  }));
  const res = useMemo(() => {
    if (!r || !g) return null;
    try {
      return gerarNpc({ ...op, origem_id: op.origem_id || null, tipo_nen_id: op.tipo_nen_id || null }, r);
    } catch (e) {
      return { erro: e.message };
    }
  }, [op, r]);

  if (!r) return <main className="mx-auto max-w-6xl px-4 py-8"><Vazio titulo="O ruleset ativo tem erros." /></main>;
  if (!g) {
    return (
      <main className="mx-auto max-w-3xl px-4 py-8">
        <Titulo>Gerador</Titulo>
        <Vazio titulo="O ruleset ativo não tem tabela de gerador.">Crie os níveis e os pesos na aba Gerador do <Link para="editor" className="text-aura underline">editor do sistema</Link>.</Vazio>
      </main>
    );
  }
  const mudar = (p) => setOp({ ...op, ...p });
  const ficha = res?.ficha;
  const d = ficha ? derive(ficha, r) : null;
  const c = ficha ? verificarCriacao(ficha, r, d) : null;
  const semente = ficha?.hatsu?.[0];

  return (
    <main className="mx-auto w-full max-w-[1480px] px-4 py-8 lg:px-8">
      <Titulo sub="Monta um NPC a partir da tabela de pesos do ruleset e entrega em rascunho para você ajustar antes de salvar.">Gerador</Titulo>
      {g.provisorio && (
        <p className="mt-3 rounded-lg border border-pendente/40 bg-pendente/10 px-3 py-2 text-sm text-pendente">
          Níveis de ameaça e pesos são provisórios (não estão no documento). Ajuste na aba Gerador do editor do sistema.
        </p>
      )}
      <div className="mt-6 grid gap-6 lg:grid-cols-[20rem_minmax(0,1fr)]">
        <Painel titulo="Entradas" className="lg:sticky lg:top-20 lg:self-start">
          <div className="space-y-3">
            <Campo id="g-origem" rotulo="Origem">
              <Selecao id="g-origem" valor={op.origem_id} aoMudar={(v) => mudar({ origem_id: v })} vazio="Aleatória" opcoes={r.origens.map((o) => ({ valor: o.id, rotulo: o.nome }))} />
            </Campo>
            <Campo id="g-nivel" rotulo="Nível de ameaça">
              <Selecao id="g-nivel" valor={op.nivel_id} aoMudar={(v) => mudar({ nivel_id: v })} opcoes={g.niveis.map((n) => ({ valor: n.id, rotulo: `${n.nome} · ${n.pontos_pericia} pts` }))} />
            </Campo>
            <Interruptor id="g-desperto" marcado={op.desperto} aoMudar={(v) => mudar({ desperto: v })} rotulo="Despertou o Nen" />
            <Campo id="g-nen" rotulo="Tipo de Nen">
              <Selecao id="g-nen" valor={op.tipo_nen_id} disabled={!op.desperto} aoMudar={(v) => mudar({ tipo_nen_id: v })} vazio="Aleatório" opcoes={r.tipos_nen.map((t) => ({ valor: t.id, rotulo: t.nome }))} />
            </Campo>
            <fieldset>
              <legend className="text-sm font-medium text-suave">Foco</legend>
              <div className="mt-1 flex flex-wrap gap-1.5">
                {g.focos.map((fo) => (
                  <button key={fo.id} type="button" aria-pressed={op.foco_id === fo.id} onClick={() => mudar({ foco_id: fo.id })} className={`min-h-10 rounded-full border px-3 text-sm ${op.foco_id === fo.id ? "border-aura bg-aura-fundo text-aura" : "border-borda text-suave"}`}>
                    {fo.nome}
                  </button>
                ))}
              </div>
            </fieldset>
            <div className="flex gap-2 pt-2">
              <Botao className="flex-1" onClick={() => mudar({ semente: Math.floor(Math.random() * 1e9) })}>Gerar outro</Botao>
              <Botao variante="primario" className="flex-1" disabled={!ficha} onClick={() => abrirRascunho(ficha)}>Ajustar e salvar</Botao>
            </div>
            <p className="text-xs text-apagado">Semente {op.semente}: a mesma semente com as mesmas entradas dá o mesmo NPC.</p>
          </div>
        </Painel>
        <div className="min-w-0 space-y-4">
          {res?.erro && <Vazio titulo={res.erro} />}
          {ficha && (
            <>
              <div>
                <p className="text-sm text-suave">Prévia do rascunho (ainda não salvo)</p>
                <div className="mt-1"><Cabecalho f={ficha} d={d} r={r} /></div>
              </div>
              <Atributos d={d} />
              {res.avisos.map((a) => <p key={a} className="text-sm text-pendente">{a}</p>)}
              <Painel titulo="Perícias"><Pericias d={d} /></Painel>
              <div className="grid gap-4 xl:grid-cols-2">
                <Painel titulo="Nen"><Nen d={d} /></Painel>
                <Painel titulo="Habilidades escolhidas (requisito cumprido)"><Habilidades d={d} /></Painel>
              </div>
              {semente && (
                <Painel titulo="Semente de Hatsu">
                  <p className="text-sm">
                    <Selo cor="aura">{r.hatsu.caracteristicas.find((x) => x.id === semente.caracteristicas[0])?.nome}</Selo>{" "}
                    grau <strong>{r.hatsu.graus.find((x) => x.id === semente.grau)?.nome}</strong>
                    {semente.condicao && <> · condição <strong>{r.hatsu.condicoes.find((x) => x.id === semente.condicao)?.nome}</strong></>}
                    {" "}· mão <strong>{r.janken.abordagens.find((x) => x.id === semente.mao)?.nome}</strong>
                    {" "}· teste <strong>{r.pericias.find((x) => x.id === semente.teste)?.nome}</strong>
                  </p>
                  <p className="mt-1 text-sm text-suave">{r.hatsu.caracteristicas.find((x) => x.id === semente.caracteristicas[0])?.descricao}</p>
                  <p className="mt-2 text-xs text-apagado">Nome e efeito ficam em branco: o Hatsu é seu para escrever.</p>
                </Painel>
              )}
              <Painel titulo="Contador de criação"><ContadorDeCriacao c={c} /></Painel>
            </>
          )}
        </div>
      </div>
    </main>
  );
}
