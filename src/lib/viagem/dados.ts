import "server-only";
import { redirect } from "next/navigation";
import { cache } from "react";
import { createClient } from "@/lib/supabase/server";

/**
 * Id do usuário logado. O proxy já barra quem não tem sessão; o redirect aqui
 * só cobre a sessão que expira entre o proxy e a renderização.
 * `cache` deduplica a chamada entre layout e página na mesma requisição.
 */
export const obterUsuarioId = cache(async (): Promise<string> => {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const id = data?.claims?.sub;
  if (!id) redirect("/login");
  return id;
});

/** Viagem do usuário logado (ou null se ainda não tem). */
export const obterMinhaViagem = cache(async () => {
  const userId = await obterUsuarioId();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("viagens")
    .select("*")
    .eq("user_id", userId)
    .maybeSingle();
  if (error) throw error;
  return data;
});
