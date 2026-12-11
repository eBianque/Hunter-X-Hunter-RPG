"use client";

// Markdown pequeno e seguro (tudo vira nó de texto do Preact; nada de HTML cru).
// Suporta: ## e ###, parágrafos, **negrito**, listas (- e 1.), tabelas com |,
// e o marcador {{tabela:nome}}, que vira uma tabela gerada do ruleset ativo.
import { TabelaRuleset } from "./tabelas";

export const semAcento = (s) => s.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();

export function slugTexto(s) {
  return semAcento(s).replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

/** Divide o texto em blocos. */
export function blocos(texto) {
  const linhas = (texto ?? "").replace(/\r/g, "").split("\n");
  const out = [];
  let i = 0;
  const ehInicioDeBloco = (l) =>
    /^#{2,3} /.test(l) || /^\{\{tabela:\w+\}\}$/.test(l.trim()) || l.startsWith("|") || /^- /.test(l) || /^\d+\. /.test(l);
  while (i < linhas.length) {
    const l = linhas[i];
    if (!l.trim()) {
      i++;
      continue;
    }
    const tab = /^\{\{tabela:(\w+)\}\}$/.exec(l.trim());
    if (l.startsWith("### ")) {
      out.push({ tipo: "h3", texto: l.slice(4).trim() });
      i++;
    } else if (l.startsWith("## ")) {
      out.push({ tipo: "h2", texto: l.slice(3).trim() });
      i++;
    } else if (tab) {
      out.push({ tipo: "tabela", nome: tab[1] });
      i++;
    } else if (l.startsWith("|")) {
      const rows = [];
      while (i < linhas.length && linhas[i].startsWith("|")) rows.push(linhas[i++]);
      const celulas = (r) =>
        r.trim().replace(/^\|/, "").replace(/\|$/, "").split(/(?<!\\)\|/).map((c) => c.trim().replace(/\\\|/g, "|"));
      const corpo = rows.filter((r) => !/^\|[\s:|-]+\|?$/.test(r.trim()));
      out.push({ tipo: "md-tabela", cabecalho: celulas(corpo[0] ?? ""), linhas: corpo.slice(1).map(celulas) });
    } else if (/^- /.test(l) || /^\d+\. /.test(l)) {
      const ordenada = /^\d+\. /.test(l);
      const itens = [];
      while (i < linhas.length && (/^- /.test(linhas[i]) || /^\d+\. /.test(linhas[i]) || /^ {2}\S/.test(linhas[i]))) {
        const li = linhas[i];
        if (/^ {2}\S/.test(li) && itens.length) itens[itens.length - 1] += "\n" + li.trim();
        else itens.push(li.replace(/^(- |\d+\. )/, ""));
        i++;
      }
      out.push({ tipo: ordenada ? "ol" : "ul", itens });
    } else {
      const ps = [];
      while (i < linhas.length && linhas[i].trim() && !ehInicioDeBloco(linhas[i])) ps.push(linhas[i++]);
      out.push({ tipo: "p", texto: ps.join("\n") });
    }
  }
  return out;
}

/** Marca as ocorrências de `termo` (sem diferenciar acento e caixa). */
function realcar(texto, termo, chave) {
  if (!termo) return texto;
  const base = semAcento(texto);
  const alvo = semAcento(termo);
  if (base.length !== texto.length || !alvo) return texto;
  const partes = [];
  let i = 0;
  let k = 0;
  for (;;) {
    const j = base.indexOf(alvo, i);
    if (j < 0) break;
    if (j > i) partes.push(texto.slice(i, j));
    partes.push(<mark key={`${chave}-${k++}`}>{texto.slice(j, j + alvo.length)}</mark>);
    i = j + alvo.length;
  }
  partes.push(texto.slice(i));
  return partes;
}

/** Texto com **negrito**, quebras de linha e realce de busca. */
export function Inline({ texto, realce }) {
  const linhas = String(texto ?? "").split("\n");
  return linhas.map((linha, n) => (
    <>
      {n > 0 && <br />}
      {linha.split(/(\*\*[^*]+\*\*)/g).map((parte, j) =>
        parte.startsWith("**") && parte.endsWith("**") && parte.length > 4 ? (
          <strong key={j} className="font-semibold text-texto">
            {realcar(parte.slice(2, -2), realce, `${n}-${j}`)}
          </strong>
        ) : (
          realcar(parte, realce, `${n}-${j}`)
        ),
      )}
    </>
  ));
}

export function TabelaSimples({ cabecalho, linhas, realce, larga = false }) {
  return (
    <div className="tabela-rolagem my-4">
      <table className={`tabela ${larga ? "" : "empilha"}`}>
        <thead>
          <tr>
            {cabecalho.map((c, i) => (
              <th key={i}>
                <Inline texto={c} />
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {linhas.map((l, i) => (
            <tr key={i}>
              {l.map((c, j) => (
                <td key={j} data-l={cabecalho[j]?.replace(/\*\*/g, "")}>
                  <Inline texto={c} realce={realce} />
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function Markdown({ texto, realce, ruleset, prefixo = "s" }) {
  return (
    <div className="prosa">
      {blocos(texto).map((b, i) => {
        switch (b.tipo) {
          case "h2":
            return (
              <h2 key={i} id={`${prefixo}-${slugTexto(b.texto)}`}>
                <Inline texto={b.texto} realce={realce} />
              </h2>
            );
          case "h3":
            return (
              <h3 key={i} id={`${prefixo}-${slugTexto(b.texto)}`}>
                <Inline texto={b.texto} realce={realce} />
              </h3>
            );
          case "tabela":
            return <TabelaRuleset key={i} nome={b.nome} ruleset={ruleset} realce={realce} />;
          case "md-tabela":
            return <TabelaSimples key={i} cabecalho={b.cabecalho} linhas={b.linhas} realce={realce} />;
          case "ul":
            return (
              <ul key={i}>
                {b.itens.map((t, j) => (
                  <li key={j}>
                    <Inline texto={t} realce={realce} />
                  </li>
                ))}
              </ul>
            );
          case "ol":
            return (
              <ol key={i}>
                {b.itens.map((t, j) => (
                  <li key={j}>
                    <Inline texto={t} realce={realce} />
                  </li>
                ))}
              </ol>
            );
          default:
            return (
              <p key={i}>
                <Inline texto={b.texto} realce={realce} />
              </p>
            );
        }
      })}
    </div>
  );
}
