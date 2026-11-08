import { imagemIcone } from "@/lib/pwa/icone";

/** Ícone do "Adicionar à Tela de Início" no iPhone (o iOS ignora o manifest). */
export const size = { width: 180, height: 180 };
export const contentType = "image/png";

export default function AppleIcon() {
  return imagemIcone(size.width);
}
