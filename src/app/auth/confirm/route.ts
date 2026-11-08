import { type EmailOtpType, isAuthError } from "@supabase/supabase-js";
import { redirect } from "next/navigation";
import type { NextRequest } from "next/server";
import { caminhoSeguro } from "@/lib/auth/rotas";
import { createClient } from "@/lib/supabase/server";

const TIPOS: EmailOtpType[] = [
  "recovery",
  "email",
  "email_change",
  "invite",
  "signup",
  "magiclink",
];

const ERRO_LINK = "/recuperar-senha?erro=link-invalido";
const ERRO_OUTRO_NAVEGADOR = "/recuperar-senha?erro=outro-navegador";

/**
 * Destino dos links enviados por e-mail (recuperação de senha). Aceita os dois
 * formatos:
 * - template próprio: /auth/confirm?token_hash=...&type=recovery&next=/redefinir-senha
 * - template padrão (PKCE): o Supabase redireciona para o redirectTo do
 *   resetPasswordForEmail com ?code=..., ex.: /auth/confirm?next=/redefinir-senha&code=...
 */
export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const tokenHash = searchParams.get("token_hash");
  const type = searchParams.get("type") as EmailOtpType | null;
  const code = searchParams.get("code");
  const next = caminhoSeguro(searchParams.get("next"));

  // O Supabase devolve ?error=...&error_code=otp_expired quando o link já não vale
  if (searchParams.has("error") || searchParams.has("error_code")) {
    console.error("Link de e-mail com erro", {
      error: searchParams.get("error"),
      error_code: searchParams.get("error_code"),
      error_description: searchParams.get("error_description"),
    });
    redirect(ERRO_LINK);
  }

  if (tokenHash && type && TIPOS.includes(type)) {
    const supabase = await createClient();
    const { error } = await supabase.auth.verifyOtp({
      type,
      token_hash: tokenHash,
    });
    if (!error) redirect(next);
    console.error("Erro em verifyOtp", error);
    redirect(type === "recovery" ? ERRO_LINK : "/login");
  }

  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) redirect(next);
    console.error("Erro em exchangeCodeForSession", error);
    // o code verifier fica em cookie no navegador que pediu a recuperação
    redirect(isVerifierAusente(error) ? ERRO_OUTRO_NAVEGADOR : ERRO_LINK);
  }

  redirect(ERRO_LINK);
}

function isVerifierAusente(erro: unknown): boolean {
  return (
    isAuthError(erro) &&
    (erro.code === "pkce_code_verifier_not_found" ||
      erro.name === "AuthPKCECodeVerifierMissingError")
  );
}
