-- =============================================================================
-- MAINTAIN (Postgres 17: VACUUM, ANALYZE, REINDEX, CLUSTER, LOCK TABLE) vem
-- dos grants padrão do Supabase e não tem uso para os papéis do cliente.
-- =============================================================================

revoke maintain on
  public.profiles,
  public.viagens,
  public.planilha_registros,
  public.sync_execucoes
from anon, authenticated;
