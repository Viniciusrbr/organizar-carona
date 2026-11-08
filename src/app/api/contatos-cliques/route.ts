import { type NextRequest, NextResponse } from "next/server";
import { cliqueContatoSchema } from "@/lib/contatos/clique";
import { relatarErro } from "@/lib/relatar-erro";
import { createClient } from "@/lib/supabase/server";

/**
 * POST /api/contatos-cliques: recebe o navigator.sendBeacon do botão
 * "Entrar em contato". Exige sessão (fica fora de ROTAS_PUBLICAS) e grava com
 * o cliente do usuário: o RLS só deixa inserir o próprio clique, e o user_id
 * vem do default auth.uid() no banco.
 */
export async function POST(request: NextRequest) {
  // só aceita chamadas do próprio site
  const origem = request.headers.get("origin");
  if (origem && new URL(origem).host !== request.nextUrl.host) {
    return new NextResponse(null, { status: 403 });
  }

  const corpo = await request.json().catch(() => null);
  const clique = cliqueContatoSchema.safeParse(corpo);
  if (!clique.success) return new NextResponse(null, { status: 400 });

  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims?.sub) return new NextResponse(null, { status: 401 });

  const { error } = await supabase.from("contatos_cliques").insert({
    origem_destino: clique.data.origem,
    aba: clique.data.aba,
  });
  if (error) {
    relatarErro("Erro ao registrar clique de contato", error);
    return new NextResponse(null, { status: 500 });
  }

  return new NextResponse(null, { status: 204 });
}
