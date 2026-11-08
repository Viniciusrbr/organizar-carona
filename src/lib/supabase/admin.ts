import "server-only";

import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/database.types";

/**
 * Cliente com a secret key: ignora RLS. Somente no servidor e somente para
 * operações que o usuário não pode fazer sozinho (sincronização da planilha,
 * checar se um telefone já está cadastrado antes do signup).
 */
export function createAdminClient() {
  const secretKey = process.env.SUPABASE_SECRET_KEY;
  if (!secretKey) throw new Error("SUPABASE_SECRET_KEY não definida");

  return createClient<Database>(
    // biome-ignore lint/style/noNonNullAssertion: variável obrigatória no .env
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    secretKey,
    { auth: { persistSession: false, autoRefreshToken: false } },
  );
}
