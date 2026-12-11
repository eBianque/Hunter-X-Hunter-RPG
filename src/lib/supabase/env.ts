/**
 * Projeto do Supabase usado quando as variáveis de ambiente não existem (por
 * exemplo, num deploy arrastado para o Netlify Drop, onde não dá para defini-las
 * antes do primeiro build). São valores públicos: a chave publicável vai para o
 * navegador de qualquer jeito, e quem protege os dados é a RLS. As variáveis de
 * ambiente, quando existem, têm prioridade.
 */
const PROJETO_PADRAO = {
  url: "https://tobqyrpaaumxwalssurc.supabase.co",
  chave: "sb_publishable_utTqPFZunLPRZItNocv18Q_esH8Fu0v",
};

/**
 * Lê as configurações do Supabase. Chamada em tempo de requisição (nunca no
 * import), para o erro aparecer com mensagem clara se algo faltar.
 */
export function lerEnvSupabase(): { url: string; chave: string } {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL || PROJETO_PADRAO.url;
  const chave =
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    PROJETO_PADRAO.chave;

  if (!url || !chave) {
    throw new Error(
      "Faltam variáveis do Supabase: defina NEXT_PUBLIC_SUPABASE_URL e " +
        "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY (veja .env.example).",
    );
  }
  return { url, chave };
}
