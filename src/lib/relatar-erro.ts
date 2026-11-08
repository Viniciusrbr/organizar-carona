import * as Sentry from "@sentry/nextjs";

/**
 * Para erros TRATADOS (a action devolve mensagem genérica em vez de lançar):
 * loga no console e manda ao Sentry. Erros lançados já chegam sozinhos pelo
 * `onRequestError` de src/instrumentation.ts. Telefones/e-mails na mensagem são
 * removidos no beforeSend (src/lib/sentry/privacidade.ts); por isso não envie
 * `details`/`hint` do Postgres, só o código.
 */
export function relatarErro(contexto: string, erro: unknown): void {
  console.error(contexto, erro);

  const codigo =
    erro && typeof erro === "object" && "code" in erro
      ? String(erro.code)
      : undefined;

  Sentry.captureException(comoError(erro), {
    tags: { contexto },
    extra: codigo ? { codigo } : undefined,
  });
}

function comoError(erro: unknown): Error {
  if (erro instanceof Error) return erro;
  if (erro && typeof erro === "object" && "message" in erro) {
    const e = new Error(String(erro.message));
    if ("name" in erro && typeof erro.name === "string") e.name = erro.name;
    return e;
  }
  return new Error(String(erro));
}
