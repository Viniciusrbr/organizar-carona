-- =============================================================================
-- Privilégios padrão do Supabase sem uso para authenticated.
-- TRUNCATE ignora o RLS; REFERENCES e TRIGGER não têm uso pelo cliente.
-- =============================================================================

revoke truncate, references, trigger on public.viagens from authenticated;
revoke references, trigger on public.planilha_registros from authenticated;
