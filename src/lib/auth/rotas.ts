/** Para onde o usuário vai depois de entrar ou se cadastrar. */
export const ROTA_INICIAL_APP = "/boas-vindas";

/**
 * Aceita só caminhos internos no ?next= (começa com "/" e não com "//" nem "/\"),
 * para evitar redirecionamento para outro site.
 */
export function caminhoSeguro(
  next: unknown,
  padrao: string = ROTA_INICIAL_APP,
): string {
  if (typeof next !== "string") return padrao;
  if (
    !next.startsWith("/") ||
    next.startsWith("//") ||
    next.startsWith("/\\")
  ) {
    return padrao;
  }
  return next;
}
