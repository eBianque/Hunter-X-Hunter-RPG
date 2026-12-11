"use client";

// Backup: exportar tudo em JSON e importar de volta, com conferência.
import { useState } from "react";
import { validarRuleset } from "@/lib/regras/ruleset";
import { COLECOES, COLECOES_OPCIONAIS, docRulesetAtivo, restaurarTudo, useLoja } from "../loja";
import { AreaTexto, Botao, Confirmar, Painel, Titulo } from "../ui";

const ROTULOS = { rulesets: "revisões do ruleset", fichas: "fichas", organizacoes: "organizações", paginas: "páginas", sessoes: "sessões" };

function montarBackup(loja) {
  return {
    formato: "hxh-backup",
    versao: 1,
    exportado_em: new Date().toISOString(),
    ruleset_ativo_id: docRulesetAtivo()?.id ?? null,
    rulesets: loja.rulesets,
    fichas: loja.fichas,
    organizacoes: loja.organizacoes,
    paginas: loja.paginas,
    sessoes: loja.sessoes,
  };
}

function conferir(texto, loja) {
  let b;
  try {
    b = JSON.parse(texto);
  } catch {
    return { erro: "Não é um JSON válido." };
  }
  if (b?.formato !== "hxh-backup") return { erro: "Este arquivo não é um backup deste site." };
  const presentes = COLECOES.filter((c) => Array.isArray(b[c]));
  for (const c of COLECOES) if (!presentes.includes(c) && !COLECOES_OPCIONAIS.includes(c)) return { erro: `O backup não tem a lista “${c}”.` };
  for (const c of presentes) if (b[c].some((x) => !x || typeof x.id !== "string")) return { erro: `Há itens sem id em “${c}”.` };
  if (!b.rulesets.some((r) => r.ativo)) return { erro: "O backup não tem nenhum ruleset ativo." };
  const invalidos = b.rulesets.filter((r) => !validarRuleset(r.dados).ok).map((r) => r.versao);
  if (b.fichas.some((f) => Object.values(f.pericias ?? {}).some((v) => typeof v !== "number"))) {
    return { erro: "Há ficha com valor que não é ponto (só pontos comprados são aceitos)." };
  }
  const resumo = COLECOES.map((c) => {
    if (!presentes.includes(c)) return { c, ausente: true, agora: loja[c].length };
    const atuais = new Set(loja[c].map((x) => x.id));
    const novos = new Set(b[c].map((x) => x.id));
    return {
      c,
      noBackup: b[c].length,
      agora: loja[c].length,
      substituidos: b[c].filter((x) => atuais.has(x.id)).length,
      criados: b[c].filter((x) => !atuais.has(x.id)).length,
      apagados: loja[c].filter((x) => !novos.has(x.id)).length,
    };
  });
  return { backup: b, resumo, invalidos };
}

export function Backup() {
  const loja = useLoja();
  const [estadoExport, setEstadoExport] = useState(null);
  const [texto, setTexto] = useState("");
  const [conf, setConf] = useState(null);
  const [confirmando, setConfirmando] = useState(false);
  const [progresso, setProgresso] = useState(null);

  const json = () => JSON.stringify(montarBackup(loja), null, 2);
  const nomeArquivo = `hxh-backup-${new Date().toLocaleDateString("sv-SE")}.json`;

  const baixar = () => {
    setEstadoExport(null);
    try {
      const url = URL.createObjectURL(new Blob([json()], { type: "application/json" }));
      const a = document.createElement("a");
      a.href = url;
      a.download = nomeArquivo;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      setEstadoExport({ erro: false, texto: `Arquivo ${nomeArquivo} baixado.` });
    } catch (e) {
      setEstadoExport({ erro: true, texto: `Não baixou (${e?.message ?? e}). Use “Copiar JSON”.` });
    }
  };
  const copiar = async () => {
    try {
      await navigator.clipboard.writeText(json());
      setEstadoExport({ erro: false, texto: "JSON copiado." });
    } catch {
      setTexto(json());
      setEstadoExport({ erro: true, texto: "Não deu para copiar automaticamente; o JSON está na caixa abaixo para copiar à mão." });
    }
  };
  const lerArquivo = async (e) => {
    const arq = e.currentTarget.files?.[0];
    if (!arq) return;
    const t = await arq.text();
    setTexto(t);
    setConf(conferir(t, loja));
  };
  const restaurar = async () => {
    setConfirmando(false);
    setProgresso({ feito: 0, total: 1 });
    try {
      await restaurarTudo(conf.backup, (feito, total) => setProgresso({ feito, total }));
      setProgresso({ feito: 1, total: 1, fim: true });
      setConf(null);
    } catch (e) {
      setProgresso({ erro: e.message });
    }
  };

  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-8">
      <Titulo sub="O plano gratuito do Supabase não guarda backup. Exporte de vez em quando.">Backup</Titulo>
      <div className="mt-6 space-y-5">
        <Painel titulo="Exportar tudo">
          <p className="text-sm text-suave">
            Ruleset ativo e todas as revisões ({loja.rulesets.length}), fichas ({loja.fichas.length}), organizações ({loja.organizacoes.length}), páginas ({loja.paginas.length}, inclusive as só do mestre) e sessões ({loja.sessoes.length}). Só escolhas: nenhum valor calculado vai no arquivo.
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <Botao variante="primario" onClick={baixar}>Baixar JSON</Botao>
            <Botao onClick={copiar}>Copiar JSON</Botao>
          </div>
          {estadoExport && <p role="status" className={`mt-2 text-sm ${estadoExport.erro ? "text-pendente" : "text-salvo"}`}>{estadoExport.texto}</p>}
        </Painel>
        <Painel titulo="Importar e substituir">
          <label htmlFor="bk-arquivo" className="block text-sm font-medium text-suave">Arquivo .json</label>
          <input id="bk-arquivo" type="file" accept=".json,application/json" onChange={lerArquivo} className="mt-1 block w-full text-sm file:mr-3 file:h-10 file:rounded-lg file:border-0 file:bg-superficie-2 file:px-3 file:text-texto" />
          <div className="mt-3">
            <label htmlFor="bk-texto" className="block text-sm font-medium text-suave">Ou cole o JSON</label>
            <AreaTexto id="bk-texto" linhas={5} valor={texto} aoMudar={(v) => { setTexto(v); setConf(null); }} className="mt-1 font-mono text-xs" />
            <Botao pequeno className="mt-2" disabled={!texto.trim()} onClick={() => setConf(conferir(texto, loja))}>Conferir</Botao>
          </div>
          {conf?.erro && <p role="alert" className="mt-3 text-sm text-erro">{conf.erro}</p>}
          {conf?.backup && (
            <div className="mt-4">
              <p className="text-sm">Exportado em {new Date(conf.backup.exportado_em).toLocaleString("pt-BR")}. Ao confirmar, o que existe hoje é substituído:</p>
              <div className="tabela-rolagem mt-2">
                <table className="tabela densa">
                  <thead><tr><th>O quê</th><th className="num">No backup</th><th className="num">Hoje</th><th className="num">Substitui</th><th className="num">Cria</th><th className="num">Apaga</th></tr></thead>
                  <tbody>
                    {conf.resumo.map((x) =>
                      x.ausente ? (
                        <tr key={x.c}><td>{ROTULOS[x.c]}</td><td colSpan={5} className="text-suave">não está neste backup: as {x.agora} de hoje ficam como estão</td></tr>
                      ) : (
                      <tr key={x.c}><td>{ROTULOS[x.c]}</td><td className="num">{x.noBackup}</td><td className="num">{x.agora}</td><td className="num">{x.substituidos}</td><td className="num">{x.criados}</td><td className={`num ${x.apagados ? "text-pendente" : ""}`}>{x.apagados}</td></tr>
                      ),
                    )}
                  </tbody>
                </table>
              </div>
              {conf.invalidos.length > 0 && <p className="mt-2 text-sm text-pendente">Revisões com erro de formato: {conf.invalidos.join(", ")}. Elas entram, mas não podem ser ativadas sem correção.</p>}
              <Botao variante="perigo" className="mt-3" onClick={() => setConfirmando(true)}>Substituir tudo pelo backup</Botao>
            </div>
          )}
          {progresso && (
            <p role="status" className={`mt-3 text-sm ${progresso.erro ? "text-erro" : progresso.fim ? "text-salvo" : "text-pendente"}`}>
              {progresso.erro ? `Parou no meio: ${progresso.erro}. Exporte de novo antes de tentar outra vez.` : progresso.fim ? "Backup restaurado." : `Gravando ${progresso.feito} de ${progresso.total}…`}
            </p>
          )}
        </Painel>
      </div>
      <Confirmar aberto={confirmando} titulo="Substituir tudo?" texto="Tudo o que existe hoje (ruleset, fichas, organizações, páginas e sessões) será trocado pelo conteúdo do backup. Exporte o estado atual antes, se quiser guardar." rotulo="Substituir" perigo aoConfirmar={restaurar} aoFechar={() => setConfirmando(false)} />
    </main>
  );
}
