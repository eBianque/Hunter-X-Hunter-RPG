-- =============================================================================
-- Endurecimento apontado pelo verificador de segurança do Supabase.
--
-- criar_profile_para_novo_usuario() é função de gatilho: só o próprio gatilho
-- em auth.users deve rodá-la. Tirar EXECUTE impede chamá-la por /rest/v1/rpc
-- (o gatilho continua funcionando: o Postgres não confere EXECUTE ao disparar).
--
-- is_mestre() fica executável por anon e authenticated DE PROPÓSITO: as
-- políticas de RLS a chamam com o papel de quem faz a consulta. Ela só responde
-- se quem pergunta é mestre, então não expõe nada.
-- =============================================================================

revoke execute on function public.criar_profile_para_novo_usuario() from public, anon, authenticated;
