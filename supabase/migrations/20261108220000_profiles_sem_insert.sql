-- =============================================================================
-- profiles: authenticated não insere mais. O profile é criado só pelo trigger
-- private.handle_new_user (security definer) no signup.
-- Estado final para authenticated em profiles: SELECT e UPDATE (nome).
-- =============================================================================

drop policy "profiles: usuário insere o próprio" on public.profiles;

-- INSERT pedido; TRUNCATE, REFERENCES e TRIGGER vêm dos grants padrão do
-- Supabase e não têm uso aqui.
revoke insert, truncate, references, trigger on public.profiles from authenticated;
