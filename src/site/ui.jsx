"use client";

// Componentes compartilhados das telas (tokens de cor do globals.css).
import NextLink from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

/**
 * As telas falam em "rotas" curtas (npc-<id>, sessao-<id>, mesa-a--b…), como no
 * protótipo. Aqui elas viram os caminhos de verdade do site.
 */
export function caminho(rota = "") {
  let m;
  const r = String(rota).replace(/^#/, "");
  if (!r || r === "inicio") return "/";
  if (["mundo", "campanha", "sistema", "modelo", "login", "sessoes", "npcs", "bestiario", "organizacoes", "gerador", "auditoria", "backup"].includes(r)) return `/${r}`;
  if (r === "editor") return "/sistema/editor";
  if ((m = /^sessao-(.+)$/.exec(r))) return `/sessoes/${m[1]}`;
  if (r === "npc-novo") return "/npcs/novo";
  if ((m = /^npc-(.+)$/.exec(r))) return `/npcs/${m[1]}`;
  if (r === "fera-nova") return "/bestiario/nova";
  if ((m = /^fera-(.+)$/.exec(r))) return `/bestiario/${m[1]}`;
  if ((m = /^mesa-(.+)$/.exec(r))) {
    const ids = m[1].split("--").filter(Boolean);
    return ids.length === 1 ? `/npcs/${ids[0]}/mesa` : `/mesa/${ids.join("--")}`;
  }
  if (r === "org-nova") return "/organizacoes/nova";
  if ((m = /^org-(.+)$/.exec(r))) return `/organizacoes/${m[1]}`;
  return `/${r}`;
}

let roteador = null;

/** Guarda o roteador do Next para ir() funcionar fora de componentes. */
export function RegistrarRoteador() {
  const r = useRouter();
  useEffect(() => {
    roteador = r;
  }, [r]);
  return null;
}

export const ir = (rota) => {
  const destino = caminho(rota);
  if (roteador) roteador.push(destino);
  else window.location.assign(destino);
};

export function Link({ para, className = "", children, ...resto }) {
  return (
    <NextLink href={caminho(para)} className={className} {...resto}>
      {children}
    </NextLink>
  );
}

const VARIANTES = {
  primario: "bg-aura text-fundo hover:brightness-110 font-medium",
  secundario: "border border-borda-forte text-texto hover:bg-superficie-2",
  fantasma: "text-suave hover:bg-superficie-2 hover:text-texto",
  perigo: "border border-erro/50 text-erro hover:bg-erro-fundo",
};

export function Botao({ variante = "secundario", className = "", pequeno = false, ...resto }) {
  return (
    <button
      type="button"
      className={`inline-flex items-center justify-center gap-2 rounded-lg ${pequeno ? "h-9 px-3 text-sm" : "h-11 px-4"} transition disabled:cursor-not-allowed disabled:opacity-50 ${VARIANTES[variante]} ${className}`}
      {...resto}
    />
  );
}

export const classeCampo =
  "block w-full rounded-lg border border-borda bg-superficie-2 px-3 text-base text-texto outline-none focus:border-aura disabled:opacity-60";

export function Campo({ id, rotulo, dica, className = "", children }) {
  return (
    <div className={className}>
      <label htmlFor={id} className="block text-sm font-medium text-suave">
        {rotulo}
      </label>
      <div className="mt-1">{children}</div>
      {dica && <p className="mt-1 text-xs text-apagado">{dica}</p>}
    </div>
  );
}

export function Entrada({ id, valor, aoMudar, tipo = "text", className = "", ...resto }) {
  return (
    <input
      id={id}
      type={tipo}
      value={valor ?? ""}
      onChange={(e) => aoMudar(tipo === "number" ? (e.currentTarget.value === "" ? "" : Number(e.currentTarget.value)) : e.currentTarget.value)}
      className={`${classeCampo} h-11 ${className}`}
      {...resto}
    />
  );
}

export function Selecao({ id, valor, aoMudar, opcoes, vazio, className = "", ...resto }) {
  return (
    <select
      id={id}
      value={valor ?? ""}
      onChange={(e) => aoMudar(e.currentTarget.value)}
      className={`${classeCampo} h-11 ${className}`}
      {...resto}
    >
      {vazio !== undefined && <option value="">{vazio}</option>}
      {opcoes.map((o) => (
        <option key={o.valor} value={o.valor}>
          {o.rotulo}
        </option>
      ))}
    </select>
  );
}

export function AreaTexto({ id, valor, aoMudar, linhas = 4, className = "", ...resto }) {
  return (
    <textarea
      id={id}
      rows={linhas}
      value={valor ?? ""}
      onChange={(e) => aoMudar(e.currentTarget.value)}
      className={`${classeCampo} py-2 leading-relaxed ${className}`}
      {...resto}
    />
  );
}

export function Interruptor({ id, marcado, aoMudar, rotulo, disabled }) {
  return (
    <label htmlFor={id} className="inline-flex min-h-11 cursor-pointer items-center gap-3 select-none">
      <input
        id={id}
        type="checkbox"
        checked={!!marcado}
        disabled={disabled}
        onChange={(e) => aoMudar(e.currentTarget.checked)}
        className="size-5 accent-[var(--color-aura)]"
      />
      <span>{rotulo}</span>
    </label>
  );
}

export function Selo({ cor = "neutro", children, className = "" }) {
  const cores = {
    neutro: "border-borda text-suave",
    aura: "border-aura/40 text-aura",
    aviso: "border-pendente/40 text-pendente",
    erro: "border-erro/40 text-erro",
  };
  return (
    <span className={`inline-flex items-center gap-1 whitespace-nowrap rounded-full border px-2 py-0.5 text-xs ${cores[cor]} ${className}`}>
      {children}
    </span>
  );
}

export function Painel({ titulo, acoes, children, className = "", id }) {
  return (
    <section id={id} className={`rounded-xl border border-borda bg-superficie ${className}`}>
      {(titulo || acoes) && (
        <header className="flex flex-wrap items-center gap-2 border-b border-borda px-4 py-3">
          {titulo && <h2 className="mr-auto text-base font-semibold">{titulo}</h2>}
          {acoes}
        </header>
      )}
      <div className="p-4">{children}</div>
    </section>
  );
}

export function Vazio({ titulo, children }) {
  return (
    <div className="rounded-xl border border-dashed border-borda-forte px-6 py-10 text-center">
      <p className="font-medium">{titulo}</p>
      {children && <div className="mt-2 text-sm text-suave">{children}</div>}
    </div>
  );
}

/** Pendente / salvando / salvo / erro. Nunca finge que salvou. */
export function StatusSalvamento({ st, aoTentarDeNovo }) {
  const hora = st.quando ? st.quando.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" }) : "";
  const mapa = {
    ocioso: { cor: "bg-apagado", texto: "Sem alterações" },
    pendente: { cor: "bg-pendente", texto: "Alterações pendentes" },
    salvando: { cor: "bg-pendente animate-pulse", texto: "Salvando…" },
    salvo: { cor: "bg-salvo", texto: `Salvo às ${hora}` },
    erro: { cor: "bg-erro", texto: "Não salvou" },
    rascunho: { cor: "bg-pendente", texto: "Rascunho, ainda não salvo" },
  };
  const m = mapa[st.estado] ?? mapa.ocioso;
  return (
    <span role="status" aria-live="polite" className="inline-flex items-center gap-2 text-sm">
      <span aria-hidden className={`size-2 rounded-full ${m.cor}`} />
      <span className={st.estado === "erro" ? "text-erro" : "text-suave"}>{m.texto}</span>
      {st.estado === "erro" && (
        <>
          <span className="text-xs text-erro/80">({st.erro})</span>
          {aoTentarDeNovo && (
            <button type="button" className="text-sm text-aura underline" onClick={aoTentarDeNovo}>
              Tentar de novo
            </button>
          )}
        </>
      )}
    </span>
  );
}

/**
 * Salvamento automático com estado visível. `salvar` recebe o valor e devolve
 * uma Promise; só depois dela resolver o status vira "salvo".
 */
export function useAutoSalvar(salvar, atraso = 900) {
  const [st, setSt] = useState({ estado: "ocioso" });
  const pendente = useRef(null);
  const timer = useRef(null);
  const emCurso = useRef(false);
  const salvarRef = useRef(salvar);
  salvarRef.current = salvar;

  const executar = async () => {
    if (emCurso.current || pendente.current === null) return;
    const valor = pendente.current;
    pendente.current = null;
    emCurso.current = true;
    setSt({ estado: "salvando" });
    try {
      await salvarRef.current(valor);
      emCurso.current = false;
      if (pendente.current !== null) executar();
      else setSt({ estado: "salvo", quando: new Date() });
    } catch (e) {
      emCurso.current = false;
      if (pendente.current === null) pendente.current = valor;
      setSt({ estado: "erro", erro: e?.message ?? String(e) });
    }
  };

  const agendar = (valor) => {
    pendente.current = valor;
    setSt({ estado: "pendente" });
    clearTimeout(timer.current);
    timer.current = setTimeout(executar, atraso);
  };

  const salvarAgora = () => {
    clearTimeout(timer.current);
    return executar();
  };

  useEffect(() => {
    const avisar = (e) => {
      if (pendente.current !== null || emCurso.current) {
        e.preventDefault();
        e.returnValue = "";
      }
    };
    window.addEventListener("beforeunload", avisar);
    return () => {
      window.removeEventListener("beforeunload", avisar);
      clearTimeout(timer.current);
      if (pendente.current !== null) executar();
    };
  }, []);

  return { st, agendar, salvarAgora };
}

/** Diálogo modal desenhado na página (o frame do artefato bloqueia confirm()). */
export function Modal({ titulo, aberto, aoFechar, children, largura = "max-w-lg" }) {
  const ref = useRef(null);
  useEffect(() => {
    if (!aberto) return;
    const antes = document.activeElement;
    ref.current?.querySelector("button, input, select, textarea")?.focus();
    const tecla = (e) => e.key === "Escape" && aoFechar?.();
    window.addEventListener("keydown", tecla);
    return () => {
      window.removeEventListener("keydown", tecla);
      antes?.focus?.();
    };
  }, [aberto]);
  if (!aberto) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 p-0 sm:items-center sm:p-4" onClick={aoFechar}>
      <div
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-label={titulo}
        className={`max-h-[92vh] w-full ${largura} overflow-y-auto rounded-t-2xl border border-borda bg-superficie p-5 sm:rounded-2xl`}
        onClick={(e) => e.stopPropagation()}
      >
        <h2 className="text-lg font-semibold">{titulo}</h2>
        <div className="mt-3">{children}</div>
      </div>
    </div>
  );
}

export function Confirmar({ aberto, titulo, texto, rotulo = "Confirmar", perigo, aoConfirmar, aoFechar }) {
  return (
    <Modal titulo={titulo} aberto={aberto} aoFechar={aoFechar}>
      <p className="text-suave">{texto}</p>
      <div className="mt-5 flex flex-wrap justify-end gap-2">
        <Botao onClick={aoFechar}>Cancelar</Botao>
        <Botao variante={perigo ? "perigo" : "primario"} onClick={aoConfirmar}>
          {rotulo}
        </Botao>
      </div>
    </Modal>
  );
}

export function Abas({ abas, atual, aoTrocar }) {
  return (
    <div role="tablist" className="-mx-1 flex gap-1 overflow-x-auto border-b border-borda pb-px">
      {abas.map((a) => (
        <button
          key={a.id}
          role="tab"
          type="button"
          aria-selected={atual === a.id}
          onClick={() => aoTrocar(a.id)}
          className={`min-h-11 whitespace-nowrap rounded-t-lg px-3 text-sm ${atual === a.id ? "border-b-2 border-aura text-texto" : "text-suave hover:text-texto"}`}
        >
          {a.rotulo}
          {a.marca ? <span className="ml-1.5 rounded-full bg-pendente/20 px-1.5 text-xs text-pendente">{a.marca}</span> : null}
        </button>
      ))}
    </div>
  );
}

export function Titulo({ children, sub, acoes }) {
  return (
    <div className="flex flex-wrap items-end gap-3">
      <div className="mr-auto min-w-0">
        <h1 className="text-[clamp(1.75rem,4vw,2.4rem)] leading-tight font-semibold tracking-tight [text-wrap:balance]">{children}</h1>
        {sub && <p className="mt-1 text-suave">{sub}</p>}
      </div>
      {acoes && <div className="flex flex-wrap gap-2">{acoes}</div>}
    </div>
  );
}

export const clonar = (x) => JSON.parse(JSON.stringify(x));
export const fmtData = (iso) =>
  iso ? new Date(iso).toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" }) : "";
