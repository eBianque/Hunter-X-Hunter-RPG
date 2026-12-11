// Supabase falso, só para testar o site localmente: um Postgres de verdade
// (com o shim de auth e as migrações do projeto) atrás de uma imitação mínima
// do PostgREST e do GoTrue. As consultas rodam com SET ROLE anon/authenticated
// e request.jwt.claims, então a RLS testada é a de verdade.
import crypto from "node:crypto";
import http from "node:http";
import pg from "pg";

const PORTA = Number(process.env.PORTA ?? 54321);
const SEGREDO = process.env.SEGREDO_JWT ?? "segredo-de-teste-com-mais-de-32-caracteres";
const SENHA = process.env.SENHA_TESTE ?? "senha-de-teste";
const pool = new pg.Pool({ host: "127.0.0.1", port: Number(process.env.PGPORT ?? 54330), user: "postgres", database: "postgres" });
pool.on("error", (e) => console.error("pool:", e.message));

const b64 = (x) => Buffer.from(x).toString("base64url");
export function assinar(payload) {
  const cab = b64(JSON.stringify({ alg: "HS256", typ: "JWT" }));
  const corpo = b64(JSON.stringify(payload));
  const ass = crypto.createHmac("sha256", SEGREDO).update(`${cab}.${corpo}`).digest("base64url");
  return `${cab}.${corpo}.${ass}`;
}
function verificar(token) {
  const [cab, corpo, ass] = String(token ?? "").split(".");
  if (!ass) return null;
  const certo = crypto.createHmac("sha256", SEGREDO).update(`${cab}.${corpo}`).digest("base64url");
  if (certo !== ass) return null;
  const p = JSON.parse(Buffer.from(corpo, "base64url").toString());
  if (p.exp && p.exp < Date.now() / 1000) return null;
  return p;
}

const ID = /^[a-z_][a-z0-9_]*$/;
const TABELAS = new Set(["profiles", "rulesets", "fichas", "organizacoes", "paginas", "sessoes"]);

function responder(res, status, corpo, extra = {}) {
  res.writeHead(status, {
    "content-type": "application/json",
    "access-control-allow-origin": "*",
    "access-control-expose-headers": "content-range",
    ...extra,
  });
  res.end(corpo === undefined ? "" : JSON.stringify(corpo));
}

const lerCorpo = (req) =>
  new Promise((ok) => {
    let d = "";
    req.on("data", (c) => (d += c));
    req.on("end", () => ok(d ? JSON.parse(d) : null));
  });

function papelDe(req) {
  const tok = (req.headers.authorization ?? "").replace(/^Bearer /i, "") || req.headers.apikey;
  const c = verificar(tok);
  if (c?.role === "authenticated" && c.sub) return { role: "authenticated", claims: c };
  return { role: "anon", claims: { role: "anon" } };
}

async function comPapel(req, sql, params) {
  const { role, claims } = papelDe(req);
  const cli = await pool.connect();
  try {
    await cli.query("begin");
    await cli.query(`set local role ${role}`);
    await cli.query("select set_config('request.jwt.claims', $1, true)", [JSON.stringify(claims)]);
    const r = await cli.query(sql, params);
    await cli.query("commit");
    return r;
  } catch (e) {
    await cli.query("rollback").catch(() => {});
    throw e;
  } finally {
    cli.release();
  }
}

function filtros(url, params) {
  const onde = [];
  for (const [k, v] of url.searchParams) {
    if (["select", "order", "on_conflict", "columns", "limit"].includes(k)) continue;
    if (!ID.test(k)) throw Object.assign(new Error("coluna inválida"), { code: "PGRST100" });
    const m = /^(eq|neq|is)\.(.*)$/.exec(v);
    if (!m) throw Object.assign(new Error(`filtro não suportado: ${v}`), { code: "PGRST100" });
    if (m[1] === "is") onde.push(`${k} is ${m[2] === "null" ? "null" : m[2] === "true" ? "true" : "false"}`);
    else {
      params.push(m[2]);
      onde.push(`${k}::text ${m[1] === "eq" ? "=" : "<>"} $${params.length}`);
    }
  }
  return onde.length ? ` where ${onde.join(" and ")}` : "";
}

function colunas(sel) {
  if (!sel || sel === "*") return "*";
  const cols = sel.split(",").map((c) => c.trim());
  if (!cols.every((c) => ID.test(c))) throw Object.assign(new Error("select inválido"), { code: "PGRST100" });
  return cols.join(", ");
}

function ordem(o) {
  if (!o) return "";
  const partes = o.split(",").map((x) => {
    const [c, dir] = x.split(".");
    if (!ID.test(c)) throw new Error("ordem inválida");
    return `${c} ${dir === "desc" ? "desc" : "asc"}`;
  });
  return ` order by ${partes.join(", ")}`;
}

function erroPg(res, e) {
  const status = e.code === "42501" ? 403 : e.code === "PGRST116" ? 406 : 400;
  responder(res, status, { code: e.code ?? "XX000", message: e.message, details: e.detail ?? null, hint: e.hint ?? null });
}

async function rest(req, res, url) {
  const [, , , alvo, fn] = url.pathname.split("/"); // /rest/v1/<tabela> | /rest/v1/rpc/<fn>
  const objeto = (req.headers.accept ?? "").includes("vnd.pgrst.object");
  if (alvo === "rpc") {
    if (!ID.test(fn)) throw new Error("função inválida");
    const corpo = (await lerCorpo(req)) ?? {};
    const tipos = await pool.query(
      `select p.parameter_name as nome, p.data_type as tipo from information_schema.parameters p
         join information_schema.routines r on r.specific_name = p.specific_name
        where r.routine_schema = 'public' and r.routine_name = $1 and p.parameter_mode = 'IN'`,
      [fn],
    );
    const args = [];
    const params = [];
    for (const { nome, tipo } of tipos.rows) {
      if (!(nome in corpo)) continue;
      const v = corpo[nome];
      params.push(typeof v === "object" ? JSON.stringify(v) : v);
      args.push(`${nome} => $${params.length}::${tipo === "jsonb" ? "jsonb" : "text"}`);
    }
    const r = await comPapel(req, `select to_jsonb(public.${fn}(${args.join(", ")})) as r`, params);
    return responder(res, 200, r.rows[0].r);
  }
  if (!TABELAS.has(alvo)) return responder(res, 404, { code: "42P01", message: "tabela desconhecida" });
  const params = [];
  if (req.method === "GET" || req.method === "HEAD") {
    const sql = `select coalesce(json_agg(t), '[]'::json) as r from (select ${colunas(url.searchParams.get("select"))} from public.${alvo}${filtros(url, params)}${ordem(url.searchParams.get("order"))}) t`;
    const linhas = (await comPapel(req, sql, params)).rows[0].r;
    if (objeto) {
      if (linhas.length !== 1) return erroPg(res, { code: "PGRST116", message: "JSON object requested, multiple (or no) rows returned" });
      return responder(res, 200, linhas[0]);
    }
    return responder(res, 200, linhas, { "content-range": `0-${Math.max(0, linhas.length - 1)}/*` });
  }
  if (req.method === "POST") {
    const corpo = await lerCorpo(req);
    const lista = Array.isArray(corpo) ? corpo : [corpo];
    const cols = [...new Set(lista.flatMap((x) => Object.keys(x)))];
    if (!cols.every((c) => ID.test(c))) throw new Error("coluna inválida");
    const upsert = (req.headers.prefer ?? "").includes("merge-duplicates");
    params.push(JSON.stringify(lista));
    const sql =
      `with ins as (insert into public.${alvo} (${cols.join(", ")}) select ${cols.join(", ")} from json_populate_recordset(null::public.${alvo}, $1::json)` +
      (upsert ? ` on conflict (id) do update set ${cols.filter((c) => c !== "id").map((c) => `${c} = excluded.${c}`).join(", ")}` : "") +
      ` returning ${colunas(url.searchParams.get("select"))}) select coalesce(json_agg(ins), '[]'::json) as r from ins`;
    const linhas = (await comPapel(req, sql, params)).rows[0].r;
    return responder(res, 201, objeto ? linhas[0] : linhas);
  }
  if (req.method === "DELETE") {
    const onde = filtros(url, params);
    if (!onde) throw Object.assign(new Error("DELETE sem filtro"), { code: "21000" });
    await comPapel(req, `delete from public.${alvo}${onde}`, params);
    return responder(res, 204);
  }
  if (req.method === "PATCH") {
    const corpo = await lerCorpo(req);
    const cols = Object.keys(corpo);
    if (!cols.every((c) => ID.test(c))) throw new Error("coluna inválida");
    params.push(JSON.stringify(corpo));
    const sets = cols.map((c) => `${c} = (json_populate_record(null::public.${alvo}, $1::json)).${c}`).join(", ");
    await comPapel(req, `update public.${alvo} set ${sets}${filtros(url, params)}`, params);
    return responder(res, 204);
  }
  responder(res, 405, { message: "método não suportado" });
}

async function sessaoPara(usuario) {
  const agora = Math.floor(Date.now() / 1000);
  const token = assinar({ sub: usuario.id, email: usuario.email, role: "authenticated", aud: "authenticated", iat: agora, exp: agora + 3600 });
  return {
    access_token: token,
    token_type: "bearer",
    expires_in: 3600,
    expires_at: agora + 3600,
    refresh_token: `r.${usuario.id}`,
    user: dadosUsuario(usuario),
  };
}
const dadosUsuario = (u) => ({
  id: u.id,
  aud: "authenticated",
  role: "authenticated",
  email: u.email,
  app_metadata: { provider: "email" },
  user_metadata: {},
  created_at: "2026-12-10T00:00:00Z",
});

async function auth(req, res, url) {
  const rota = url.pathname.replace("/auth/v1", "");
  if (rota === "/token") {
    const corpo = (await lerCorpo(req)) ?? {};
    const tipo = url.searchParams.get("grant_type");
    let u = null;
    if (tipo === "password") {
      const r = await pool.query("select id, email from auth.users where email = $1", [corpo.email]);
      if (r.rows[0] && corpo.password === SENHA) u = r.rows[0];
    } else if (tipo === "refresh_token") {
      const id = String(corpo.refresh_token ?? "").replace(/^r\./, "");
      const r = await pool.query("select id, email from auth.users where id::text = $1", [id]);
      u = r.rows[0] ?? null;
    }
    if (!u) return responder(res, 400, { code: "invalid_credentials", error_code: "invalid_credentials", msg: "Invalid login credentials", message: "Invalid login credentials" });
    return responder(res, 200, await sessaoPara(u));
  }
  if (rota === "/user") {
    const c = verificar((req.headers.authorization ?? "").replace(/^Bearer /i, ""));
    if (!c?.sub) return responder(res, 401, { code: "bad_jwt", message: "invalid JWT" });
    return responder(res, 200, dadosUsuario({ id: c.sub, email: c.email }));
  }
  if (rota === "/logout") return responder(res, 204);
  if (rota === "/.well-known/jwks.json") return responder(res, 200, { keys: [] });
  responder(res, 404, { message: `rota de auth não simulada: ${rota}` });
}

http
  .createServer(async (req, res) => {
    const url = new URL(req.url, `http://${req.headers.host}`);
    if (req.method === "OPTIONS") {
      res.writeHead(204, {
        "access-control-allow-origin": "*",
        "access-control-allow-methods": "GET,POST,PATCH,DELETE,OPTIONS,HEAD",
        "access-control-allow-headers": "authorization,apikey,content-type,prefer,x-client-info,accept-profile,content-profile,range,accept,x-supabase-api-version",
        "access-control-max-age": "600",
      });
      return res.end();
    }
    try {
      if (url.pathname.startsWith("/rest/v1/")) return await rest(req, res, url);
      if (url.pathname.startsWith("/auth/v1/")) return await auth(req, res, url);
      responder(res, 404, { message: "não simulado" });
    } catch (e) {
      erroPg(res, e);
    }
  })
  .listen(PORTA, "127.0.0.1", () => console.log(`supabase falso em http://127.0.0.1:${PORTA}`));
