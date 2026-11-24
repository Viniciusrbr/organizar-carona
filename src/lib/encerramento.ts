import { NextResponse } from "next/server";

/**
 * O app foi encerrado depois do congresso. Só "/" (a página de agradecimento)
 * e os arquivos gerados no build continuam no ar; o resto redireciona para "/"
 * e as APIs respondem 410 Gone. Sem Supabase em nenhum desses caminhos.
 */

/** Arquivos gerados pelo Next (metadata) que continuam respondendo. */
const ARQUIVOS_ESTATICOS = [
  "/favicon.ico",
  "/robots.txt",
  "/manifest.webmanifest",
  // prévia de links no WhatsApp
  "/opengraph-image",
  // ícones do app instalado (PWA)
  "/icones",
  "/apple-icon",
];

export function rotaLiberada(pathname: string): boolean {
  if (pathname === "/") return true;
  return ARQUIVOS_ESTATICOS.some(
    (rota) => pathname === rota || pathname.startsWith(`${rota}/`),
  );
}

export function ehApi(pathname: string): boolean {
  return pathname === "/api" || pathname.startsWith("/api/");
}

/** 410 Gone para as rotas de API desligadas. */
export function respostaEncerrada() {
  return NextResponse.json(
    { erro: "O app de caronas foi encerrado." },
    { status: 410, headers: { "Cache-Control": "no-store" } },
  );
}

/**
 * Apaga os cookies de sessão do Supabase (`sb-*`) que tenham ficado no
 * navegador: as contas não existem mais.
 */
export function limparCookiesDeSessao(
  nomes: string[],
  resposta: NextResponse,
): NextResponse {
  for (const nome of nomes) {
    if (nome.startsWith("sb-")) resposta.cookies.delete(nome);
  }
  return resposta;
}
