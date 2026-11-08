import { createClient } from "@supabase/supabase-js";
import { NextResponse } from "next/server";
import type { Database } from "@/lib/database.types";

// Pública (está em ROTAS_PUBLICAS) e sem cache: cada chamada consulta o banco.
export const dynamic = "force-dynamic";

const TIMEOUT_MS = 5_000;
const SEM_CACHE = { "Cache-Control": "no-store, max-age=0" };

/**
 * GET /api/health: confere se o banco responde chamando contar_participantes()
 * como anon (sem sessão nem secret key). Nunca devolve a contagem nem detalhes
 * do erro, só o status.
 */
export async function GET() {
  const supabase = createClient<Database>(
    // biome-ignore lint/style/noNonNullAssertion: variável obrigatória no .env
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    // biome-ignore lint/style/noNonNullAssertion: variável obrigatória no .env
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    { auth: { persistSession: false, autoRefreshToken: false } },
  );

  try {
    const { error } = await supabase
      .rpc("contar_participantes")
      .abortSignal(AbortSignal.timeout(TIMEOUT_MS));
    if (error) throw error;
  } catch (erro) {
    // Só log: quem alerta é o monitor que chama esta rota (evita encher o
    // Sentry com um evento por checagem enquanto o banco estiver fora).
    console.error("Health: banco não respondeu", erro);
    return NextResponse.json(
      { ok: false, banco: "erro" },
      { status: 503, headers: SEM_CACHE },
    );
  }

  return NextResponse.json({ ok: true, banco: "ok" }, { headers: SEM_CACHE });
}
