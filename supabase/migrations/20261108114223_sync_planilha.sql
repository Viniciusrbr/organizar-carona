-- =============================================================================
-- Sincronização da planilha: log de execuções, remoção de ausentes e agendamento
-- =============================================================================

-- -----------------------------------------------------------------------------
-- sync_execucoes: log de cada sincronização. A contagem de linhas do CSV da
-- última execução sem erro serve de referência para a proteção de 80% antes
-- de remover registros ausentes.
-- -----------------------------------------------------------------------------
create table public.sync_execucoes (
  id bigint generated always as identity primary key,
  iniciado_em timestamptz not null default now(),
  finalizado_em timestamptz,
  linhas_csv int,                 -- linhas de dados no CSV baixado
  registros int,                  -- enviados após consentimento e deduplicação
  inseridos int,
  atualizados int,
  ignorados int,                  -- vinculados ou com carimbo mais antigo
  removidos int,
  remocao_pulada boolean not null default false,
  motivo_remocao_pulada text,
  erro text,                      -- null = execução concluída
  resumo jsonb                    -- resumo do parser (sem telefones)
);

create index sync_execucoes_ok_idx on public.sync_execucoes (iniciado_em desc)
  where erro is null and finalizado_em is not null;

alter table public.sync_execucoes enable row level security;
-- sem policies: só a service_role (que ignora RLS) acessa
revoke all on public.sync_execucoes from anon, authenticated;

-- -----------------------------------------------------------------------------
-- remover_ausentes_planilha: apaga registros NÃO vinculados cuja chave_origem
-- não está na lista recebida (a pessoa apagou a resposta ou retirou o
-- consentimento). A proteção de 80% é feita pela rota antes de chamar.
-- -----------------------------------------------------------------------------
create function public.remover_ausentes_planilha(chaves text[])
returns int
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_removidos int;
begin
  if chaves is null or cardinality(chaves) = 0 then
    raise exception 'lista de chaves vazia: nada será removido' using errcode = '22023';
  end if;

  delete from public.planilha_registros r
  where r.user_id is null
    and not (r.chave_origem = any (chaves));

  get diagnostics v_removidos = row_count;
  return v_removidos;
end;
$$;

revoke all on function public.remover_ausentes_planilha(text[]) from public, anon, authenticated;
grant execute on function public.remover_ausentes_planilha(text[]) to service_role;

-- -----------------------------------------------------------------------------
-- Agendamento (pg_cron + pg_net). As extensões ficam habilitadas, mas o job
-- NÃO é criado aqui: ative depois do deploy (instruções abaixo).
-- -----------------------------------------------------------------------------
create extension if not exists pg_cron with schema pg_catalog;
create extension if not exists pg_net with schema extensions;

-- Para ativar, depois do deploy, rode no SQL Editor do Supabase:
--
-- 1) Guarde o segredo no Vault (mesmo valor de SYNC_SECRET da Vercel):
--
--   select vault.create_secret('<valor do SYNC_SECRET>', 'sync_secret');
--
-- 2) Crie o job (troque a URL pela de produção):
--
--   select cron.schedule(
--     'sincronizar-planilha',
--     '*/15 * * * *',
--     $job$
--     select net.http_post(
--       url := 'https://SEU-DOMINIO-DE-PRODUCAO/api/sync-planilha',
--       headers := jsonb_build_object(
--         'Content-Type', 'application/json',
--         'x-sync-secret', (
--           select decrypted_secret from vault.decrypted_secrets
--           where name = 'sync_secret'
--         )
--       ),
--       body := '{}'::jsonb,
--       timeout_milliseconds := 60000
--     );
--     $job$
--   );
--
-- Para pausar: select cron.unschedule('sincronizar-planilha');
-- Histórico: select * from cron.job_run_details order by start_time desc limit 20;
-- Respostas HTTP: select * from net._http_response order by created desc limit 20;
