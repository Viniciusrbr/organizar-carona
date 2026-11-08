-- =============================================================================
-- Segurança em profiles
-- 1. authenticated só pode alterar o nome; telefone não muda depois do
--    cadastro e o profile não pode ser apagado pelo cliente (exclusão de conta
--    só via auth.users, que apaga o profile em cascata).
-- 2. Telefone precisa ser celular brasileiro em E.164 (+55 DDD 9XXXX-XXXX),
--    para barrar signup feito direto pela API do Supabase.
-- 3. Signup exige o aceite de compartilhamento de dados no user_metadata.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 1. Permissões
-- -----------------------------------------------------------------------------
revoke update, delete on public.profiles from authenticated;
grant update (nome) on public.profiles to authenticated;

drop policy "profiles: usuário apaga o próprio" on public.profiles;

-- -----------------------------------------------------------------------------
-- 2. Check do telefone (dados atuais conferidos antes: todos passam)
-- -----------------------------------------------------------------------------
alter table public.profiles
  drop constraint profiles_telefone_check,
  add constraint profiles_telefone_check
    check (telefone ~ '^\+55[1-9][1-9]9[0-9]{8}$');

comment on column public.profiles.telefone is
  'Celular brasileiro em E.164 (ex.: +5511999998888), usado no WhatsApp. Não muda depois do cadastro.';

-- -----------------------------------------------------------------------------
-- 3. Trigger de signup valida o aceite
-- O app manda aceite_compartilhamento_em (ISO 8601, gerado no servidor) no
-- options.data do signUp. Ausente ou inválido faz o signup falhar.
-- -----------------------------------------------------------------------------
create or replace function private.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_aceite_texto text := nullif(trim(new.raw_user_meta_data ->> 'aceite_compartilhamento_em'), '');
  v_aceite timestamptz;
begin
  if v_aceite_texto is null then
    raise exception 'Aceite de compartilhamento de dados ausente'
      using errcode = 'check_violation';
  end if;

  begin
    v_aceite := v_aceite_texto::timestamptz;
  exception when others then
    raise exception 'Aceite de compartilhamento de dados inválido'
      using errcode = 'check_violation';
  end;

  if v_aceite > now() + interval '5 minutes' then
    raise exception 'Aceite de compartilhamento de dados no futuro'
      using errcode = 'check_violation';
  end if;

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
