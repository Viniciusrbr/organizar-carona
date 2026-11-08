-- =============================================================================
-- "Este sou eu": segunda proteção contra a pessoa ver o próprio registro da
-- planilha na lista (ex.: cadastrou o WhatsApp errado e o onboarding não
-- encontrou o registro pelo telefone).
-- =============================================================================

-- Primeira palavra do nome, sem acento e em minúsculas ("  ÂNGELA Maria" → "angela").
-- translate() em vez da extensão unaccent, para não depender dela.
create function private.primeiro_nome_normalizado(nome text)
returns text
language sql
immutable
set search_path = ''
as $$
  select lower(translate(
    split_part(trim(regexp_replace(coalesce(nome, ''), '\s+', ' ', 'g')), ' ', 1),
    'áàâãäéèêëíìîïóòôõöúùûüçñÁÀÂÃÄÉÈÊËÍÌÎÏÓÒÔÕÖÚÙÛÜÇÑ',
    'aaaaaeeeeiiiiooooouuuucnAAAAAEEEEIIIIOOOOOUUUUCN'
  ));
$$;

revoke all on function private.primeiro_nome_normalizado(text) from public, anon, authenticated;

-- -----------------------------------------------------------------------------
-- reivindicar_registro_por_nome: vincula um registro da planilha ao usuário
-- logado MESMO COM TELEFONE DIFERENTE, desde que:
--   * o registro esteja livre (user_id nulo);
--   * o usuário ainda não tenha nenhum registro vinculado;
--   * o primeiro nome do registro seja igual ao do profile (sem acento e sem
--     diferenciar maiúsculas).
-- Só vincula: NÃO cria nem altera a viagem (a do app continua valendo). O
-- registro vinculado sai de participantes_lista.
-- Retorna: 'vinculado' | 'nome_diferente' | 'registro_indisponivel' | 'ja_tem_registro'.
-- -----------------------------------------------------------------------------
create function public.reivindicar_registro_por_nome(registro_id bigint)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_nome_profile text;
  v_registro public.planilha_registros;
  v_primeiro text;
begin
  if v_uid is null then
    raise exception 'Não autenticado' using errcode = '42501';
  end if;

  select p.nome into v_nome_profile
  from public.profiles p
  where p.id = v_uid;

  if v_nome_profile is null then
    raise exception 'Perfil não encontrado' using errcode = 'P0002';
  end if;

  select * into v_registro
  from public.planilha_registros r
  where r.id = registro_id
  for update;

  if not found or v_registro.user_id is not null then
    return 'registro_indisponivel';
  end if;

  if exists (select 1 from public.planilha_registros r where r.user_id = v_uid) then
    return 'ja_tem_registro';
  end if;

  v_primeiro := private.primeiro_nome_normalizado(v_nome_profile);
  if v_primeiro = ''
     or v_primeiro is distinct from private.primeiro_nome_normalizado(v_registro.nome) then
    return 'nome_diferente';
  end if;

  update public.planilha_registros r
  set user_id = v_uid, vinculado_em = now()
  where r.id = registro_id;

  return 'vinculado';
end;
$$;

revoke all on function public.reivindicar_registro_por_nome(bigint) from public, anon;
grant execute on function public.reivindicar_registro_por_nome(bigint) to authenticated;
