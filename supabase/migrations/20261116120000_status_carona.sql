-- =============================================================================
-- Status da carona, separado para ida (chegada) e volta (partida)
-- * viagens: + status_ida, status_volta (padrão 'procurando') e
--   pessoas_no_grupo (1 a 8, padrão 1). Default constante: o ADD COLUMN não
--   reescreve a tabela.
-- * participantes_lista e participantes_proximos devolvem os campos novos.
--   Registros da planilha aparecem como 'procurando' e grupo de 1.
-- Permissões: as colunas novas seguem os grants e as policies de viagens
-- (authenticated lê todas e só insere/edita a própria; anon não acessa).
-- =============================================================================

create type public.status_carona as enum (
  'procurando',         -- procurando carona
  'combinado',          -- já combinou a carona
  'tenho_vagas',        -- tem lugar sobrando para oferecer
  'por_conta_propria'   -- vai sozinho (táxi, carro próprio etc.)
);

alter table public.viagens
  add column status_ida public.status_carona not null default 'procurando',
  add column status_volta public.status_carona not null default 'procurando',
  add column pessoas_no_grupo smallint not null default 1
    constraint viagens_pessoas_no_grupo_check check (pessoas_no_grupo between 1 and 8);

comment on column public.viagens.status_ida is
  'Situação da carona na ida (do local de chegada até a Mariápolis).';
comment on column public.viagens.status_volta is
  'Situação da carona na volta (da Mariápolis até o local de partida).';
comment on column public.viagens.pessoas_no_grupo is
  'Quantas pessoas viajam juntas, contando com o próprio usuário.';

-- -----------------------------------------------------------------------------
-- participantes_lista: colunas novas só podem ir no fim em "create or replace".
-- -----------------------------------------------------------------------------
create or replace view public.participantes_lista
with (security_invoker = true)
as
select
  'app'::text as origem,
  p.id as user_id,
  null::bigint as registro_id,
  p.nome,
  p.telefone,
  v.chegada_meio,
  v.chegada_local,
  v.chegada_codigo,
  v.chegada_em,
  v.chegada_voo,
  v.partida_meio,
  v.partida_local,
  v.partida_codigo,
  v.partida_em,
  v.partida_voo,
  v.observacoes,
  v.confirmado_em,
  false as precisa_revisao,
  v.status_ida,
  v.status_volta,
  v.pessoas_no_grupo
from public.profiles p
join public.viagens v on v.user_id = p.id

union all

select
  'planilha'::text as origem,
  null::uuid as user_id,
  r.id as registro_id,
  r.nome,
  r.telefone,
  r.chegada_meio,
  r.chegada_local,
  r.chegada_codigo,
  r.chegada_em,
  r.chegada_voo,
  r.partida_meio,
  r.partida_local,
  r.partida_codigo,
  r.partida_em,
  r.partida_voo,
  r.observacoes,
  null::timestamptz as confirmado_em,
  r.precisa_revisao,
  'procurando'::public.status_carona as status_ida,
  'procurando'::public.status_carona as status_volta,
  1::smallint as pessoas_no_grupo
from public.planilha_registros r
where r.user_id is null
  and r.consentimento;

revoke all on public.participantes_lista from public, anon, authenticated;
grant select on public.participantes_lista to authenticated;

-- -----------------------------------------------------------------------------
-- participantes_proximos: + status (do trecho da linha: status_ida na chegada,
-- status_volta na partida) e pessoas_no_grupo. O tipo de retorno muda, então
-- a função é recriada.
-- -----------------------------------------------------------------------------
drop function public.participantes_proximos(int);

create function public.participantes_proximos(janela_horas int default 2)
returns table (
  tipo text,
  origem text,
  user_id uuid,
  registro_id bigint,
  nome text,
  telefone text,
  meio public.meio_transporte,
  local text,
  codigo public.codigo_local,
  data_hora timestamptz,
  voo text,
  diferenca_minutos int,
  confirmado_em timestamptz,
  observacoes text,
  precisa_revisao boolean,
  status public.status_carona,
  pessoas_no_grupo smallint
)
language sql
stable
security invoker
set search_path = ''
as $$
  with eu as (
    select v.chegada_codigo, v.chegada_em, v.partida_codigo, v.partida_em
    from public.viagens v
    where v.user_id = (select auth.uid())
  ),
  janela as (
    select make_interval(hours => greatest(1, least(coalesce(janela_horas, 2), 24))) as j
  ),
  resultado as (
    select
      'chegada'::text as tipo, l.origem, l.user_id, l.registro_id, l.nome, l.telefone,
      l.chegada_meio as meio, l.chegada_local as local, l.chegada_codigo as codigo,
      l.chegada_em as data_hora, l.chegada_voo as voo,
      (extract(epoch from (l.chegada_em - eu.chegada_em)) / 60)::int as diferenca_minutos,
      l.confirmado_em, l.observacoes, l.precisa_revisao,
      l.status_ida as status, l.pessoas_no_grupo
    from public.participantes_lista l
    cross join eu
    cross join janela
    where eu.chegada_codigo is not null
      and eu.chegada_codigo <> 'OUTRO'
      and eu.chegada_em is not null
      and l.chegada_codigo = eu.chegada_codigo
      and l.chegada_em between eu.chegada_em - janela.j and eu.chegada_em + janela.j
      and l.user_id is distinct from (select auth.uid())

    union all

    select
      'partida'::text, l.origem, l.user_id, l.registro_id, l.nome, l.telefone,
      l.partida_meio, l.partida_local, l.partida_codigo,
      l.partida_em, l.partida_voo,
      (extract(epoch from (l.partida_em - eu.partida_em)) / 60)::int,
      l.confirmado_em, l.observacoes, l.precisa_revisao,
      l.status_volta, l.pessoas_no_grupo
    from public.participantes_lista l
    cross join eu
    cross join janela
    where eu.partida_codigo is not null
      and eu.partida_codigo <> 'OUTRO'
      and eu.partida_em is not null
      and l.partida_codigo = eu.partida_codigo
      and l.partida_em between eu.partida_em - janela.j and eu.partida_em + janela.j
      and l.user_id is distinct from (select auth.uid())
  )
  select *
  from resultado
  order by tipo, abs(diferenca_minutos), nome;
$$;

revoke all on function public.participantes_proximos(int) from public, anon;
grant execute on function public.participantes_proximos(int) to authenticated;
