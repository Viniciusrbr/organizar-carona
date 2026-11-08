/** biome-ignore-all lint/a11y/noSvgWithoutTitle: SVG desenhado na imagem (não é DOM); <title> viraria texto visível */
import { ImageResponse } from "next/og";

/** Cores do tema (--primary e --primary-foreground de globals.css em hex). */
export const TERRACOTA = "#b93917";
export const CREME = "#fefbf8";

/**
 * Ícone do app (tela inicial do celular): carro do logotipo em fundo
 * terracota, ocupando o quadrado todo. O sistema recorta em círculo ou
 * squircle; o carro fica dentro da "zona segura" (80% central) dos ícones
 * maskable, então a mesma imagem serve para os dois propósitos.
 */
export function imagemIcone(tamanho: number) {
  const carro = Math.round(tamanho * 0.52);
  return new ImageResponse(
    <div
      style={{
        display: "flex",
        width: "100%",
        height: "100%",
        alignItems: "center",
        justifyContent: "center",
        background: TERRACOTA,
      }}
    >
      <svg
        width={carro}
        height={carro}
        viewBox="0 0 24 24"
        fill="none"
        stroke={CREME}
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
        style={{ transform: "rotate(-6deg)" }}
        aria-hidden="true"
      >
        <path d="m21 8-2 2-1.5-3.7A2 2 0 0 0 15.646 5H8.4a2 2 0 0 0-1.903 1.257L5 10 3 8" />
        <path d="M7 14h.01" />
        <path d="M17 14h.01" />
        <rect width="18" height="8" x="3" y="10" rx="2" />
        <path d="M5 18v2" />
        <path d="M19 18v2" />
      </svg>
    </div>,
    { width: tamanho, height: tamanho },
  );
}
