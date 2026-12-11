"use client";

// Camada de dados das telas, sobre o Supabase. Mesma interface do protótipo:
// estado (listas na memória), gravar/apagar (otimista, com fila por item) e
// o ruleset ativo validado. Quem decide o que cada um lê e grava é a RLS do
// banco; aqui só se escolhe o que buscar.
//
// Roda só no navegador: a Casca só mostra as telas depois de montar, então
// este estado de módulo nunca existe no servidor (onde vazaria entre pessoas).
import { useSyncExternalStore } from "react";
import { validarRuleset } from "@/lib/regras/ruleset";
import { criarClienteNavegador } from "@/lib/supabase/cliente";

export const COLECOES = ["rulesets", "fichas", "organizacoes", "paginas", "sessoes"];
/** Coleções que backups antigos podem não ter: ausentes, ficam como estão. */
export const COLECOES_OPCIONAIS = ["sessoes"];

// Colunas que o site grava em cada tabela. atualizado_em é do banco (gatilho).
const COLUNAS = {
  rulesets: ["id", "versao", "dados", "nota", "criado_em", "ativo"],
  fichas: [
    "id", "tipo", "nome", "dono_id", "ruleset_id", "origem_id", "tipo_nen_id", "nao_desperto", "pericias",
    "pericias_nen", "habilidades", "hatsu", "extra", "nivel_ameaca", "tags", "notas", "publico", "criado_em",
  ],
  organizacoes: ["id", "nome", "resumo", "objetivos", "segredos", "membros", "publico", "criado_em"],
  paginas: ["id", "slug", "titulo", "corpo", "seccao", "ordem", "publico", "criado_em"],
  sessoes: ["id", "numero", "titulo", "data", "status", "preparacao", "registro", "criado_em"],
};

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const clonar = (x) => JSON.parse(JSON.stringify(x));

export const estado = {
  modo: "carregando", // "pronto" | "erro"
  rulesets: [],
  paginas: [],
  fichas: [],
  organizacoes: [],
  sessoes: [],
  sessao: null, // { id, nome, email, papel }
  aviso: null,
  mestreCarregado: false,
};

let versao = 0;
const ouvintes = new Set();

export function emitir() {
  versao++;
  ouvintes.forEach((f) => f());
}

const assinar = (f) => {
  ouvintes.add(f);
  return () => ouvintes.delete(f);
};

/** Re-renderiza o componente a cada mudança da loja. */
export function useLoja() {
  useSyncExternalStore(assinar, () => versao, () => 0);
  return estado;
}

let supabase = null;
const cliente = () => (supabase ??= criarClienteNavegador());

// ---------------------------------------------------------------------------
// Ruleset ativo (validado uma vez por documento)
// ---------------------------------------------------------------------------

let cacheRuleset = { doc: undefined, ruleset: null, erros: [] };

export function docRulesetAtivo() {
  const ativos = estado.rulesets.filter((r) => r.ativo);
  const lista = ativos.length ? ativos : estado.rulesets;
  return [...lista].sort((a, b) => b.versao - a.versao)[0] ?? null;
}

export function rulesetAtivo() {
  const doc = docRulesetAtivo();
  if (cacheRuleset.doc !== doc) {
    const v = validarRuleset(doc?.dados);
    cacheRuleset = { doc, ruleset: v.ok ? v.ruleset : null, erros: v.ok ? [] : v.erros };
  }
  return cacheRuleset;
}

export const ehMestre = () => estado.sessao?.papel === "mestre";

// ---------------------------------------------------------------------------
// Carga
// ---------------------------------------------------------------------------

/** O banco guarda data vazia como null; os campos de texto querem "". */
function daTabela(colecao, linha) {
  if (colecao === "sessoes") return { ...linha, data: linha.data ?? "" };
  return linha;
}

function paraTabela(colecao, linha) {
  const saida = {};
  for (const c of COLUNAS[colecao]) if (linha[c] !== undefined) saida[c] = linha[c];
  if (colecao === "sessoes" && !saida.data) saida.data = null;
  if ("nivel_ameaca" in saida && !saida.nivel_ameaca) saida.nivel_ameaca = null;
  return saida;
}

let iniciada = false;

/**
 * Chamada pela Casca, no navegador, com o que o servidor já leu (respeitando a
 * RLS da sessão): ruleset(s) e páginas. Se for o mestre, busca o resto.
 */
export function iniciarLoja({ sessao, rulesets, paginas }) {
  if (!iniciada) {
    iniciada = true;
    estado.rulesets = rulesets ?? [];
    estado.paginas = paginas ?? [];
    estado.modo = "pronto";
  }
  definirSessao(sessao);
}

let sessaoCarregada = null;

export function definirSessao(sessao) {
  const chave = sessao ? `${sessao.id}:${sessao.papel}` : null;
  estado.sessao = sessao ?? null;
  if (chave === sessaoCarregada) return emitir();
  sessaoCarregada = chave;
  if (sessao?.papel === "mestre") {
    estado.mestreCarregado = false;
    emitir();
    carregarDoMestre();
  } else {
    estado.fichas = [];
    estado.organizacoes = [];
    estado.sessoes = [];
    estado.mestreCarregado = false;
    emitir();
  }
}

async function buscar(colecao, ordem) {
  let q = cliente().from(colecao).select("*");
  for (const [coluna, asc] of ordem) q = q.order(coluna, { ascending: asc });
  const { data, error } = await q;
  if (error) throw error;
  return data.map((l) => daTabela(colecao, l));
}

export async function carregarDoMestre() {
  try {
    const [fichas, organizacoes, sessoes, rulesets, paginas] = await Promise.all([
      buscar("fichas", [["nome", true]]),
      buscar("organizacoes", [["nome", true]]),
      buscar("sessoes", [["numero", true]]),
      buscar("rulesets", [["versao", true]]),
      buscar("paginas", [["seccao", true], ["ordem", true]]),
    ]);
    Object.assign(estado, { fichas, organizacoes, sessoes, rulesets, paginas, mestreCarregado: true, aviso: null });
  } catch (e) {
    estado.aviso = `Não consegui carregar os dados do mestre: ${traduzirErro(e).message}. Recarregue a página.`;
  }
  emitir();
}

// ---------------------------------------------------------------------------
// Gravação: otimista, uma fila por item, uma nova tentativa se a rede cair
// ---------------------------------------------------------------------------

const filas = new Map();

function enfileirar(caminho, tarefa) {
  const anterior = filas.get(caminho) ?? Promise.resolve();
  const proxima = anterior.catch(() => {}).then(tarefa);
  filas.set(caminho, proxima);
  return proxima;
}

export function traduzirErro(e) {
  const codigo = e?.code;
  const texto = String(e?.message ?? "");
  if (codigo === "42501" || /row-level security|permission denied/i.test(texto))
    return new Error("sem permissão (a sessão de mestre pode ter expirado; entre de novo)");
  if (codigo === "23505") return new Error("já existe um item com esse identificador (por exemplo, o mesmo endereço de página)");
  if (codigo === "23514" || codigo === "23502" || codigo === "22P02" || codigo === "22007")
    return new Error(`o banco recusou o dado (${texto})`);
  if (codigo === "PGRST301" || /jwt/i.test(texto)) return new Error("a sessão expirou; entre de novo");
  if (e instanceof TypeError || /fetch|network/i.test(texto)) return new Error("sem conexão com o servidor agora");
  return new Error(texto || "erro desconhecido");
}

const ehFalhaDeRede = (e) => e instanceof TypeError || /fetch|network/i.test(String(e?.message ?? ""));

async function comUmaNovaTentativa(fn) {
  try {
    return await fn();
  } catch (e) {
    if (!ehFalhaDeRede(e)) throw e;
    await new Promise((r) => setTimeout(r, 400 + Math.random() * 600));
    return fn();
  }
}

async function exigir(promessa) {
  const { data, error } = await promessa;
  if (error) throw error;
  return data;
}

function trocarLocal(colecao, linha) {
  const lista = estado[colecao];
  const i = lista.findIndex((x) => x.id === linha.id);
  estado[colecao] = i >= 0 ? lista.map((x, j) => (j === i ? linha : x)) : [...lista, linha];
}

/** Grava a linha inteira (insere ou substitui). */
export function gravar(colecao, linha) {
  const copia = clonar(linha);
  trocarLocal(colecao, copia);
  emitir();
  return enfileirar(`${colecao}/${copia.id}`, () =>
    comUmaNovaTentativa(() => exigir(cliente().from(colecao).upsert(paraTabela(colecao, copia)).select("id"))),
  ).then(
    () => copia,
    (e) => {
      throw traduzirErro(e);
    },
  );
}

export function apagar(colecao, id) {
  estado[colecao] = estado[colecao].filter((x) => x.id !== id);
  emitir();
  return enfileirar(`${colecao}/${id}`, () =>
    comUmaNovaTentativa(() => exigir(cliente().from(colecao).delete().eq("id", id))),
  ).catch((e) => {
    throw traduzirErro(e);
  });
}

export const novoId = () =>
  globalThis.crypto?.randomUUID?.() ??
  "10000000-1000-4000-8000-100000000000".replace(/[018]/g, (c) =>
    (Number(c) ^ (Math.random() * 16) >> (Number(c) / 4)).toString(16),
  );

export const agoraIso = () => new Date().toISOString();

/** Nova revisão ativa do ruleset; o banco desativa a anterior na mesma transação. */
export async function aplicarRevisao(dados, nota) {
  try {
    const nova = await exigir(cliente().rpc("aplicar_revisao", { p_dados: clonar(dados), p_nota: nota ?? "" }));
    estado.rulesets = [...estado.rulesets.map((r) => ({ ...r, ativo: false })), nova];
    emitir();
    return nova;
  } catch (e) {
    throw traduzirErro(e);
  }
}

/**
 * Ids que não são UUID (backups do protótipo) ganham um UUID novo, e as
 * referências entre fichas, ruleset, organizações e sessões acompanham.
 */
export function prepararBackup(backup) {
  const b = clonar(backup);
  const troca = new Map();
  const novo = (id) => {
    if (typeof id !== "string" || UUID.test(id)) return id;
    if (!troca.has(id)) troca.set(id, novoId());
    return troca.get(id);
  };
  for (const c of COLECOES) if (Array.isArray(b[c])) for (const linha of b[c]) linha.id = novo(linha.id);
  for (const f of b.fichas ?? []) {
    f.ruleset_id = f.ruleset_id ? novo(f.ruleset_id) : null;
    if (f.dono_id && !UUID.test(f.dono_id)) f.dono_id = null;
  }
  for (const o of b.organizacoes ?? []) for (const m of o.membros ?? []) m.ficha_id = novo(m.ficha_id);
  for (const s of b.sessoes ?? []) {
    if (!s.data) s.data = null;
    if (Array.isArray(s.preparacao?.npcs)) s.preparacao.npcs = s.preparacao.npcs.map(novo);
  }
  for (const c of COLECOES) {
    if (!Array.isArray(b[c])) continue;
    b[c] = b[c].map((linha) => {
      const { atualizado_em, ...resto } = linha;
      return { ...paraTabela(c, resto), atualizado_em };
    });
  }
  return b;
}

/** Substitui tudo pelo conteúdo de um backup, numa transação só no banco. */
export async function restaurarTudo(backup, aoProgredir) {
  try {
    aoProgredir?.(0, 1);
    await exigir(cliente().rpc("restaurar_backup", { p_backup: prepararBackup(backup) }));
    aoProgredir?.(1, 1);
  } catch (e) {
    throw traduzirErro(e);
  }
  await carregarDoMestre();
}
