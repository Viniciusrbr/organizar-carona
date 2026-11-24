import { type NextRequest, NextResponse } from "next/server";
import {
  ehApi,
  limparCookiesDeSessao,
  respostaEncerrada,
  rotaLiberada,
} from "@/lib/encerramento";

/**
 * App encerrado: tudo que não é "/" nem arquivo estático vai para "/" (307),
 * inclusive links antigos de WhatsApp e e-mail (/cadastro, /login,
 * /minha-viagem, /proximos, /auth/confirm...). As APIs respondem 410.
 * Não cria cliente Supabase nem atualiza sessão. A lógica antiga de sessão
 * continua em src/lib/supabase/proxy.ts (updateSession), sem uso.
 */
export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const cookies = request.cookies.getAll().map((c) => c.name);

  let resposta: NextResponse;
  if (rotaLiberada(pathname)) {
    resposta = NextResponse.next();
  } else if (ehApi(pathname)) {
    resposta = respostaEncerrada();
  } else {
    const url = request.nextUrl.clone();
    url.pathname = "/";
    url.search = "";
    resposta = NextResponse.redirect(url, 307);
  }

  return limparCookiesDeSessao(cookies, resposta);
}

export const config = {
  matcher: [
    /*
     * Todas as rotas, exceto:
     * - _next/static, _next/image (arquivos estáticos e otimização de imagem)
     * - _vercel (scripts do Analytics e do Speed Insights)
     * - favicon.ico e imagens
     */
    "/((?!_next/static|_next/image|_vercel|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
