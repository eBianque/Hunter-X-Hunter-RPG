import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { ehRotaDeMestre } from "@/lib/rotas";
import type { Database } from "@/lib/db/tipos";
import { lerEnvSupabase } from "./env";

/**
 * Roda em toda navegação: renova a sessão do Supabase (cookies) e barra as
 * rotas de mestre para quem não está logado ou não tem papel 'mestre'.
 */
export async function atualizarSessaoEProteger(request: NextRequest) {
  let resposta = NextResponse.next({ request });
  const { url, chave } = lerEnvSupabase();

  const supabase = createServerClient<Database>(url, chave, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesParaGravar, cabecalhos) {
        cookiesParaGravar.forEach(({ name, value }) =>
          request.cookies.set(name, value),
        );
        resposta = NextResponse.next({ request });
        cookiesParaGravar.forEach(({ name, value, options }) =>
          resposta.cookies.set(name, value, options),
        );
        // Cache-Control: private, no-store — resposta com cookie de sessão
        // nunca pode ser servida de cache para outra pessoa.
        Object.entries(cabecalhos).forEach(([nome, valor]) =>
          resposta.headers.set(nome, valor),
        );
      },
    },
  });

  // Não coloque código entre createServerClient e getClaims: é aqui que a
  // sessão é validada e, se preciso, renovada.
  const { data } = await supabase.auth.getClaims();
  const usuarioId = data?.claims?.sub ?? null;

  const { pathname, search } = request.nextUrl;
  if (!ehRotaDeMestre(pathname)) return resposta;

  if (!usuarioId) {
    return redirecionarMantendoCookies(
      request,
      resposta,
      `/login?next=${encodeURIComponent(pathname + search)}`,
    );
  }

  const { data: perfil } = await supabase
    .from("profiles")
    .select("papel")
    .eq("id", usuarioId)
    .maybeSingle();

  if (perfil?.papel !== "mestre") {
    return redirecionarMantendoCookies(request, resposta, "/login?erro=sem-permissao");
  }

  return resposta;
}

/** Redireciona sem perder os cookies de sessão que acabaram de ser renovados. */
function redirecionarMantendoCookies(
  request: NextRequest,
  base: NextResponse,
  destino: string,
) {
  const redirecionamento = NextResponse.redirect(new URL(destino, request.url));
  base.cookies.getAll().forEach((cookie) => redirecionamento.cookies.set(cookie));
  for (const nome of ["cache-control", "expires", "pragma"]) {
    const valor = base.headers.get(nome);
    if (valor) redirecionamento.headers.set(nome, valor);
  }
  return redirecionamento;
}
