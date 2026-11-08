// TEMPORÁRIO: confere se o beforeSend do Sentry apaga telefones e e-mails.
// Apagar este arquivo e a entrada em ROTAS_API_PUBLICAS (src/lib/supabase/proxy.ts)
// depois do teste.
import { timingSafeEqual } from "node:crypto";
import { type NextRequest, NextResponse } from "next/server";

// mesma checagem de src/app/api/sync-planilha/route.ts
function segredoValido(recebido: string | null): boolean {
  const esperado = process.env.SYNC_SECRET;
  if (!esperado || !recebido) return false;
  const a = Buffer.from(recebido);
  const b = Buffer.from(esperado);
  return a.length === b.length && timingSafeEqual(a, b);
}

export async function POST(request: NextRequest) {
  if (!segredoValido(request.headers.get("x-sync-secret"))) {
    return NextResponse.json({ erro: "Não autorizado" }, { status: 401 });
  }

  // não tratado de propósito: chega ao Sentry pelo onRequestError
  throw new Error(
    "teste de privacidade +5591987654321 fulano@exemplo.com (91) 98765-4321",
  );
}
