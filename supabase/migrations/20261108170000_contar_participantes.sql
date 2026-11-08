-- =============================================================================
-- contar_participantes: número de pessoas na lista, para a landing (pública).
-- security definer: anon não lê participantes_lista nem as tabelas; a função
-- devolve só a contagem, sem nenhum dado pessoal.
-- Mesma definição da lista do app (participantes_lista): usuários com viagem
-- + registros da planilha não vinculados e com consentimento.
-- =============================================================================
create function public.contar_participantes()
returns int
language sql
stable
security definer
set search_path = ''
as $$
  select count(*)::int from public.participantes_lista;
$$;

revoke all on function public.contar_participantes() from public, anon, authenticated;
grant execute on function public.contar_participantes() to anon, authenticated;
