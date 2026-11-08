import { notFound } from "next/navigation";
import { imagemIcone } from "@/lib/pwa/icone";

/**
 * Ícones do manifest (/icones/192 e /icones/512), gerados no build.
 * Precisa estar em ROTAS_PUBLICAS: o navegador baixa sem cookies de sessão.
 */
const TAMANHOS = ["192", "512"];

export const dynamicParams = false;

export function generateStaticParams() {
  return TAMANHOS.map((tamanho) => ({ tamanho }));
}

export async function GET(
  _request: Request,
  { params }: RouteContext<"/icones/[tamanho]">,
) {
  const { tamanho } = await params;
  if (!TAMANHOS.includes(tamanho)) notFound();
  return imagemIcone(Number(tamanho));
}
