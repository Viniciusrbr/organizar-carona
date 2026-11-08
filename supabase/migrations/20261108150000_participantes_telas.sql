-- =============================================================================
-- Telas /proximos e /participantes
-- * participantes_lista: + precisa_revisao (selo "Horário a confirmar");
--   usuários do app só aparecem se tiverem viagem (confirmada ou não).
-- * participantes_proximos: + observacoes e precisa_revisao nos cards. Lê de
--   participantes_lista, então segue a mesma regra de quem aparece.
-- =============================================================================

-- Colunas novas só podem ser acrescentadas no fim em "create or replace view".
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
  false as precisa_revisao
-- só quem tem viagem (confirmada ou não); profiles sem viagem ficam de fora.
-- Viagem sem confirmado_em veio da planilha (vincular_registro_planilha): a
-- tela mostra o mesmo selo de "dados da planilha" para ela.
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
  r.precisa_revisao
from public.planilha_registros r
where r.user_id is null
  and r.consentimento;

revoke all on public.participantes_lista from public, anon, authenticated;
grant select on public.participantes_lista to authenticated;

-- O tipo de retorno muda: precisa recriar a função.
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
  precisa_revisao boolean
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
      l.confirmado_em, l.observacoes, l.precisa_revisao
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
      l.confirmado_em, l.observacoes, l.precisa_revisao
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
