-- =============================================================================
-- contatos_cliques: um registro por clique em "Entrar em contato", para o
-- painel /admin. Não guarda o telefone nem quem é o destino: só quem clicou, a
-- origem do destino (app/planilha), a aba e a data.
--
-- Acesso: authenticated só INSERE os próprios cliques (user_id vem do
-- default auth.uid(); a coluna nem pode ser enviada). Ninguém lê pelo cliente
-- (sem SELECT nem policy de leitura); o painel lê com a service_role.
-- =============================================================================
create table public.contatos_cliques (
  id bigint generated always as identity primary key,
  user_id uuid not null default auth.uid()
    references auth.users (id) on delete cascade,
  origem_destino text not null
    check (origem_destino in ('app', 'planilha')),
  aba text not null
    check (aba in ('proximos', 'participantes')),
  criado_em timestamptz not null default now()
);

comment on table public.contatos_cliques is
  'Cliques em "Entrar em contato" (sem telefone nem destino). Só insert próprio pelo cliente; leitura só pela service_role.';

-- FK (exclusão em cascata do usuário) e agregação por dia
create index contatos_cliques_user_id_idx on public.contatos_cliques (user_id);
create index contatos_cliques_criado_em_idx on public.contatos_cliques (criado_em);

alter table public.contatos_cliques enable row level security;

create policy "insere os próprios cliques"
  on public.contatos_cliques
  for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

-- Remove os privilégios padrão do Supabase e libera só o necessário:
-- INSERT nas duas colunas informadas pelo app (user_id, id e criado_em vêm
-- dos defaults). Sem SELECT/UPDATE/DELETE: nem os próprios cliques são lidos.
revoke all on public.contatos_cliques from public, anon, authenticated;
grant insert (origem_destino, aba) on public.contatos_cliques to authenticated;

-- -----------------------------------------------------------------------------
-- contatos_cliques_por_dia: total de cliques por dia no fuso do evento.
-- security invoker + execute só para service_role (que ignora o RLS).
-- -----------------------------------------------------------------------------
create function public.contatos_cliques_por_dia()
returns table (dia date, total int)
language sql
stable
security invoker
set search_path = ''
as $$
  select
    (c.criado_em at time zone 'America/Sao_Paulo')::date as dia,
    count(*)::int as total
  from public.contatos_cliques c
  group by 1
  order by 1 desc;
$$;

revoke all on function public.contatos_cliques_por_dia() from public, anon, authenticated;
grant execute on function public.contatos_cliques_por_dia() to service_role;
