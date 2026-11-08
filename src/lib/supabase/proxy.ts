import { createServerClient } from "@supabase/ssr";
import { type NextRequest, NextResponse } from "next/server";
import type { Database } from "@/lib/database.types";

/**
 * Rotas acessíveis sem login (route group `app/(public)` e afins).
 * Qualquer outra rota é tratada como parte de `app/(app)` e exige sessão.
 * Route groups não aparecem na URL, então a lista precisa ser mantida aqui.
 */
const ROTAS_PUBLICAS = [
  "/login",
  "/cadastro",
  "/recuperar-senha",
  // exige a sessão de recuperação; a própria página trata link expirado
  "/redefinir-senha",
  "/auth",
  // prévia de links (WhatsApp etc.): os robôs não têm sessão
  "/opengraph-image",
  // precisa responder sem login para os robôs lerem (ver src/app/robots.ts)
  "/robots.txt",
  // instalação como app (PWA): o navegador baixa sem cookies de sessão
  "/manifest.webmanifest",
  "/icones",
  "/apple-icon",
];
// Rotas com autenticação própria (header x-sync-secret), não por sessão.
const ROTAS_API_PUBLICAS = [
  "/api/sync-planilha",
  // TEMPORÁRIO: teste de privacidade do Sentry; remover junto com a rota
  "/api/sentry-teste",
];

function isRotaPublica(pathname: string) {
  if (pathname === "/") return true;
  return [...ROTAS_PUBLICAS, ...ROTAS_API_PUBLICAS].some(
    (rota) => pathname === rota || pathname.startsWith(`${rota}/`),
  );
}

export async function updateSession(request: NextRequest) {
  let supabaseResponse = NextResponse.next({ request });

  const supabase = createServerClient<Database>(
    // biome-ignore lint/style/noNonNullAssertion: variável obrigatória no .env
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    // biome-ignore lint/style/noNonNullAssertion: variável obrigatória no .env
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet, headers) {
          for (const { name, value } of cookiesToSet) {
            request.cookies.set(name, value);
          }
          supabaseResponse = NextResponse.next({ request });
          for (const { name, value, options } of cookiesToSet) {
            supabaseResponse.cookies.set(name, value, options);
          }
          for (const [key, value] of Object.entries(headers)) {
            supabaseResponse.headers.set(key, value);
          }
        },
      },
    },
  );

  // Não coloque código entre createServerClient e getClaims(): isso pode
  // causar logouts aleatórios difíceis de depurar.
  const { data } = await supabase.auth.getClaims();
  const user = data?.claims;

  const { pathname, search } = request.nextUrl;

  if (!user && !isRotaPublica(pathname)) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    url.search = "";
    url.searchParams.set("next", `${pathname}${search}`);

    // Mantém os cookies de sessão (ex.: limpeza de sessão expirada).
    const redirect = NextResponse.redirect(url);
    for (const cookie of supabaseResponse.cookies.getAll()) {
      redirect.cookies.set(cookie);
    }
    return redirect;
  }

  // Retorne supabaseResponse como está. Se precisar de outra resposta,
  // copie os cookies dela, senão browser e servidor saem de sincronia.
  return supabaseResponse;
}
