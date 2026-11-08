-- =============================================================================
-- Schema inicial: profiles, viagens, planilha_registros
-- =============================================================================

create schema if not exists private;

-- -----------------------------------------------------------------------------
-- Enums
-- -----------------------------------------------------------------------------
create type public.meio_transporte as enum ('aviao', 'onibus', 'carro', 'outro');

-- MARIAPOLIS: sai/chega direto do local do evento (ex.: de carro)
create type public.codigo_local as enum ('GRU', 'CGH', 'VCP', 'TIETE', 'MARIAPOLIS', 'OUTRO');

-- -----------------------------------------------------------------------------
-- Função utilitária: updated_at
-- -----------------------------------------------------------------------------
create function private.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

-- -----------------------------------------------------------------------------
-- profiles (1:1 com auth.users)
-- -----------------------------------------------------------------------------
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  nome text not null check (length(trim(nome)) between 1 and 120),
  telefone text not null unique check (telefone ~ '^\+[1-9][0-9]{7,14}$'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on column public.profiles.telefone is 'E.164 (ex.: +5511999998888), usado no WhatsApp.';

create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function private.set_updated_at();

-- -----------------------------------------------------------------------------
-- viagens (1 por usuário). Todos os campos de viagem são anuláveis.
-- -----------------------------------------------------------------------------
create table public.viagens (
  user_id uuid primary key references public.profiles (id) on delete cascade,

  chegada_meio public.meio_transporte,
  chegada_local text,                       -- texto livre (ex.: "Aeroporto de Guarulhos T2")
  chegada_codigo public.codigo_local,
  chegada_em timestamptz,
  chegada_voo text,                         -- cia/nº do voo (ou empresa do ônibus)

  partida_meio public.meio_transporte,
  partida_local text,
  partida_codigo public.codigo_local,
  partida_em timestamptz,
  partida_voo text,

  observacoes text check (length(observacoes) <= 1000),
  confirmado_em timestamptz,

  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  -- só vale quando as duas datas existem
  constraint viagens_partida_depois_da_chegada
    check (chegada_em is null or partida_em is null or partida_em > chegada_em)
);

create index viagens_chegada_idx on public.viagens (chegada_codigo, chegada_em);
create index viagens_partida_idx on public.viagens (partida_codigo, partida_em);

create trigger viagens_set_updated_at
  before update on public.viagens
  for each row execute function private.set_updated_at();

-- -----------------------------------------------------------------------------
-- planilha_registros (cópia da planilha; escrita só via sincronizar_planilha)
-- Campos de viagem anuláveis e sem check de ordem: os dados da planilha têm erros.
-- -----------------------------------------------------------------------------
create table public.planilha_registros (
  id bigint generated always as identity primary key,
  chave_origem text not null unique,

  carimbo timestamptz,                      -- "Carimbo de data/hora" do Google Forms
  nome text,
  telefone text check (telefone ~ '^\+[1-9][0-9]{7,14}$'),  -- E.164; null se não deu para normalizar
  telefone_original text,

  chegada_meio public.meio_transporte,
  chegada_local text,
  chegada_codigo public.codigo_local,
  chegada_em timestamptz,
  chegada_voo text,

  partida_meio public.meio_transporte,
  partida_local text,
  partida_codigo public.codigo_local,
  partida_em timestamptz,
  partida_voo text,

  observacoes text,                         -- "Precisa de algum suporte?" + textos que não couberam nos campos
  consentimento boolean not null default false,  -- autorização para compartilhamento de dados
  raw jsonb,                                -- linha original do CSV
  precisa_revisao boolean not null default false,
  campos_revisao text[] not null default '{}',   -- campos suspeitos (ex.: {chegada_em,partida_em})

  user_id uuid unique references public.profiles (id) on delete set null,
  vinculado_em timestamptz,

  sincronizado_em timestamptz not null default now(),
  created_at timestamptz not null default now(),

  constraint planilha_registros_chave_origem_formato check (
    chave_origem = telefone
    or (telefone is null and chave_origem like 'linha:%')
  )
);

comment on column public.planilha_registros.chave_origem is
  'Telefone em E.164 ou, se o telefone for inválido, ''linha:<hash de nome+carimbo>''. Gerada pelo parser da planilha.';

comment on column public.planilha_registros.user_id is
  'Preenchido quando alguém reivindica o registro. sincronizar_planilha nunca altera registros vinculados.';

create index planilha_registros_telefone_idx on public.planilha_registros (telefone);
create index planilha_registros_chegada_idx on public.planilha_registros (chegada_codigo, chegada_em)
  where user_id is null;
create index planilha_registros_partida_idx on public.planilha_registros (partida_codigo, partida_em)
  where user_id is null;

-- -----------------------------------------------------------------------------
-- Trigger: cria o profile no signup a partir do user_metadata
-- O app deve mandar nome e telefone (já em E.164) no options.data do signUp.
-- Telefone duplicado ou ausente faz o signup falhar.
-- -----------------------------------------------------------------------------
create function private.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, nome, telefone)
  values (
    new.id,
    trim(new.raw_user_meta_data ->> 'nome'),
    trim(new.raw_user_meta_data ->> 'telefone')
  );
  return new;
end;
$$;

revoke all on function private.handle_new_user() from public, anon, authenticated;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function private.handle_new_user();

-- -----------------------------------------------------------------------------
-- RLS
-- -----------------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.viagens enable row level security;
alter table public.planilha_registros enable row level security;

-- anon não acessa nada
revoke all on public.profiles, public.viagens, public.planilha_registros from anon;
-- ninguém escreve na planilha pelo cliente (apenas service role / secret key)
revoke insert, update, delete, truncate on public.planilha_registros from authenticated;

-- profiles
create policy "profiles: autenticados leem"
  on public.profiles for select to authenticated
  using (true);

create policy "profiles: usuário insere o próprio"
  on public.profiles for insert to authenticated
  with check (id = (select auth.uid()));

create policy "profiles: usuário edita o próprio"
  on public.profiles for update to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

create policy "profiles: usuário apaga o próprio"
  on public.profiles for delete to authenticated
  using (id = (select auth.uid()));

-- viagens
create policy "viagens: autenticados leem"
  on public.viagens for select to authenticated
  using (true);

create policy "viagens: usuário insere a própria"
  on public.viagens for insert to authenticated
  with check (user_id = (select auth.uid()));

create policy "viagens: usuário edita a própria"
  on public.viagens for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

create policy "viagens: usuário apaga a própria"
  on public.viagens for delete to authenticated
  using (user_id = (select auth.uid()));

-- planilha_registros: só leitura
create policy "planilha_registros: autenticados leem"
  on public.planilha_registros for select to authenticated
  using (true);

-- -----------------------------------------------------------------------------
-- sincronizar_planilha: upsert dos registros vindos do parser da planilha.
-- `registros` é um array JSON de objetos com as chaves iguais às colunas de
-- planilha_registros (chave_origem, carimbo, nome, telefone, ..., campos_revisao).
-- id, user_id, vinculado_em e created_at enviados são ignorados.
-- Regras:
--   * nunca altera linha com user_id preenchido (o app é a fonte da verdade);
--   * só substitui se o carimbo recebido for igual ou mais recente que o salvo
--     (igual permite reprocessar a mesma resposta com o parser corrigido);
--   * chave_origem repetida no mesmo lote: fica a de carimbo mais recente.
-- Retorna {recebidos, inseridos, atualizados, ignorados}.
-- -----------------------------------------------------------------------------
create function public.sincronizar_planilha(registros jsonb)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_recebidos int;
  v_inseridos int;
  v_atualizados int;
begin
  if registros is null or jsonb_typeof(registros) <> 'array' then
    raise exception 'registros deve ser um array JSON' using errcode = '22023';
  end if;

  v_recebidos := jsonb_array_length(registros);

  with entrada as (
    select distinct on (r.chave_origem) r.*
    from jsonb_populate_recordset(null::public.planilha_registros, registros) r
    where r.chave_origem is not null
    order by r.chave_origem, r.carimbo desc nulls last
  ),
  upsert as (
    insert into public.planilha_registros as t (
      chave_origem, carimbo, nome, telefone, telefone_original,
      chegada_meio, chegada_local, chegada_codigo, chegada_em, chegada_voo,
      partida_meio, partida_local, partida_codigo, partida_em, partida_voo,
      observacoes, consentimento, raw, precisa_revisao, campos_revisao,
      sincronizado_em
    )
    select
      e.chave_origem, e.carimbo, e.nome, e.telefone, e.telefone_original,
      e.chegada_meio, e.chegada_local, e.chegada_codigo, e.chegada_em, e.chegada_voo,
      e.partida_meio, e.partida_local, e.partida_codigo, e.partida_em, e.partida_voo,
      e.observacoes,
      coalesce(e.consentimento, false),
      e.raw,
      coalesce(e.precisa_revisao, false),
      coalesce(e.campos_revisao, '{}'),
      now()
    from entrada e
    on conflict (chave_origem) do update set
      carimbo = excluded.carimbo,
      nome = excluded.nome,
      telefone = excluded.telefone,
      telefone_original = excluded.telefone_original,
      chegada_meio = excluded.chegada_meio,
      chegada_local = excluded.chegada_local,
      chegada_codigo = excluded.chegada_codigo,
      chegada_em = excluded.chegada_em,
      chegada_voo = excluded.chegada_voo,
      partida_meio = excluded.partida_meio,
      partida_local = excluded.partida_local,
      partida_codigo = excluded.partida_codigo,
      partida_em = excluded.partida_em,
      partida_voo = excluded.partida_voo,
      observacoes = excluded.observacoes,
      consentimento = excluded.consentimento,
      raw = excluded.raw,
      precisa_revisao = excluded.precisa_revisao,
      campos_revisao = excluded.campos_revisao,
      sincronizado_em = excluded.sincronizado_em
    where t.user_id is null
      and (t.carimbo is null or excluded.carimbo >= t.carimbo)
    returning (xmax = 0) as inserido
  )
  select
    count(*) filter (where inserido),
    count(*) filter (where not inserido)
  into v_inseridos, v_atualizados
  from upsert;

  return jsonb_build_object(
    'recebidos', v_recebidos,
    'inseridos', v_inseridos,
    'atualizados', v_atualizados,
    'ignorados', v_recebidos - v_inseridos - v_atualizados
  );
end;
$$;

revoke all on function public.sincronizar_planilha(jsonb) from public, anon, authenticated;
grant execute on function public.sincronizar_planilha(jsonb) to service_role;

-- -----------------------------------------------------------------------------
-- vincular_registro_planilha: o usuário reivindica um registro da planilha
-- cujo telefone é igual ao do seu profile. Se ele ainda não tem viagem,
-- a viagem é pré-preenchida com os dados do registro (sem confirmado_em).
-- -----------------------------------------------------------------------------
create function public.vincular_registro_planilha(registro_id bigint)
returns public.planilha_registros
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_telefone text;
  v_registro public.planilha_registros;
begin
  if v_uid is null then
    raise exception 'Não autenticado' using errcode = '42501';
  end if;

  select p.telefone into v_telefone
  from public.profiles p
  where p.id = v_uid;

  if v_telefone is null then
    raise exception 'Perfil não encontrado' using errcode = 'P0002';
  end if;

  select * into v_registro
  from public.planilha_registros r
  where r.id = registro_id
  for update;

  if not found or v_registro.telefone is distinct from v_telefone then
    raise exception 'Registro não encontrado ou telefone não confere' using errcode = 'P0002';
  end if;

  -- já vinculado a este usuário: idempotente
  if v_registro.user_id = v_uid then
    return v_registro;
  end if;

  if v_registro.user_id is not null then
    raise exception 'Registro já vinculado a outro usuário' using errcode = '23505';
  end if;

  if exists (select 1 from public.planilha_registros r where r.user_id = v_uid) then
    raise exception 'Você já vinculou outro registro da planilha' using errcode = '23505';
  end if;

  update public.planilha_registros r
  set user_id = v_uid, vinculado_em = now()
  where r.id = registro_id
  returning * into v_registro;

  insert into public.viagens (
    user_id,
    chegada_meio, chegada_local, chegada_codigo, chegada_em, chegada_voo,
    partida_meio, partida_local, partida_codigo, partida_em, partida_voo,
    observacoes
  )
  values (
    v_uid,
    v_registro.chegada_meio, v_registro.chegada_local, v_registro.chegada_codigo,
    v_registro.chegada_em, v_registro.chegada_voo,
    v_registro.partida_meio, v_registro.partida_local, v_registro.partida_codigo,
    -- campos nulos são copiados como nulos. Se as duas datas existirem e a
    -- partida não for depois da chegada (erro da planilha), a partida fica
    -- nula para não violar viagens_partida_depois_da_chegada.
    case
      when v_registro.chegada_em is null or v_registro.partida_em > v_registro.chegada_em
        then v_registro.partida_em
    end,
    v_registro.partida_voo,
    v_registro.observacoes
  )
  on conflict (user_id) do nothing;

  return v_registro;
end;
$$;

revoke all on function public.vincular_registro_planilha(bigint) from public, anon;
grant execute on function public.vincular_registro_planilha(bigint) to authenticated;

-- -----------------------------------------------------------------------------
-- participantes_lista: usuários do app + registros da planilha não vinculados
-- security_invoker: respeita o RLS de quem consulta
-- -----------------------------------------------------------------------------
create view public.participantes_lista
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
  v.confirmado_em
from public.profiles p
left join public.viagens v on v.user_id = p.id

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
  null::timestamptz as confirmado_em
from public.planilha_registros r
where r.user_id is null
  and r.consentimento;

revoke all on public.participantes_lista from public, anon, authenticated;
grant select on public.participantes_lista to authenticated;

-- -----------------------------------------------------------------------------
-- participantes_proximos: quem chega/parte pelo mesmo local (exceto OUTRO)
-- dentro de ±janela_horas do usuário logado. janela_horas é limitada a 1..24.
-- diferenca_minutos > 0: a outra pessoa chega/parte depois de mim.
-- -----------------------------------------------------------------------------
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
  confirmado_em timestamptz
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
      l.confirmado_em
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
      l.confirmado_em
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
