import { isAuthError } from "@supabase/supabase-js";

const MENSAGENS: Record<string, string> = {
  invalid_credentials: "E-mail ou senha incorretos.",
  user_already_exists:
    "Este e-mail já está cadastrado. Entre ou recupere sua senha.",
  email_exists: "Este e-mail já está cadastrado. Entre ou recupere sua senha.",
  weak_password:
    "Senha fraca. Use pelo menos 8 caracteres, misturando letras e números.",
  same_password: "A nova senha precisa ser diferente da atual.",
  over_request_rate_limit:
    "Muitas tentativas em pouco tempo. Aguarde alguns minutos e tente de novo.",
  over_email_send_rate_limit:
    "Muitos e-mails enviados em pouco tempo. Aguarde alguns minutos e tente de novo.",
  email_address_invalid: "E-mail inválido.",
  email_address_not_authorized:
    "Não foi possível enviar e-mail para este endereço. Fale com a organização.",
  email_not_confirmed: "Confirme seu e-mail antes de entrar.",
  otp_expired: "O link expirou ou já foi usado. Peça um novo.",
  signup_disabled: "Os cadastros estão fechados no momento.",
  session_not_found: "Sua sessão expirou. Entre novamente.",
  user_not_found: "Usuário não encontrado.",
};

export const ERRO_GENERICO = "Algo deu errado. Tente novamente.";

/** Traduz um erro do Supabase Auth para uma mensagem em português. */
export function traduzirErroAuth(erro: unknown): string {
  if (isAuthError(erro)) {
    if (erro.code && erro.code in MENSAGENS) return MENSAGENS[erro.code];
    if (erro.status === 429) return MENSAGENS.over_request_rate_limit;
  }
  return ERRO_GENERICO;
}

/** Erro de uso normal (senha errada, e-mail já cadastrado...): não vale alerta. */
export function isErroEsperadoAuth(erro: unknown): boolean {
  return (
    isAuthError(erro) &&
    ((erro.code !== undefined && erro.code in MENSAGENS) || erro.status === 429)
  );
}

/** O trigger handle_new_user falhou (ex.: telefone duplicado). */
export function isErroAoSalvarUsuario(erro: unknown): boolean {
  return (
    isAuthError(erro) &&
    (erro.code === "unexpected_failure" ||
      /database error saving new user/i.test(erro.message))
  );
}
