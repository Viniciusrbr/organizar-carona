/** biome-ignore-all lint/a11y/noSvgWithoutTitle: SVG desenhado na imagem (não é DOM); <title> viraria texto visível */
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import type { ReactNode } from "react";

/**
 * Prévia do link (WhatsApp, Telegram, redes sociais), no estilo do convite
 * oficial do Congresso Gen 2 — 60 anos. Gerada no build (estática).
 * A rota /opengraph-image precisa estar em ROTAS_PUBLICAS no proxy, senão os
 * robôs de prévia recebem o redirect para o login.
 */

export const alt =
  "Caronas do Congresso Gen 2 — 60 anos: combine sua carona até a Mariápolis Ginetta, 20 a 22 de novembro de 2026.";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

// Cores tiradas do convite
const CREME = "#FEF9F3";
const MARINHO = "#1F2A4A";
const VERMELHO = "#D0402A";
const DOURADO = "#F0A92B";
const LARANJA = "#E9783A";
const CINZA = "#4A5370";

const pasta = join(process.cwd(), "assets/og");
const [serif700, sans600, sans700, logo] = await Promise.all([
  readFile(join(pasta, "source-serif-4-latin-700-normal.woff")),
  readFile(join(pasta, "source-sans-3-latin-600-normal.woff")),
  readFile(join(pasta, "source-sans-3-latin-700-normal.woff")),
  readFile(join(pasta, "gen60.png")),
]);
const logoSrc = `data:image/png;base64,${logo.toString("base64")}`;

export default function Image() {
  return new ImageResponse(
    <div
      style={{
        position: "relative",
        display: "flex",
        width: "100%",
        height: "100%",
        alignItems: "center",
        background: CREME,
        fontFamily: "Source Sans 3",
        color: MARINHO,
      }}
    >
      <Decoracao />

      {/* Coluna do logo */}
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          width: 450,
          paddingLeft: 40,
          gap: 18,
        }}
      >
        {/* biome-ignore lint/performance/noImgElement: ImageResponse só aceita <img> */}
        <img src={logoSrc} width={390} height={278} alt="" />
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 10,
            padding: "10px 22px",
            borderRadius: 999,
            background: MARINHO,
            color: CREME,
            fontSize: 22,
            fontWeight: 700,
            letterSpacing: 2,
          }}
        >
          <IconeCarro />
          APP DE CARONAS
        </div>
      </div>

      {/* Divisor */}
      <div
        style={{
          display: "flex",
          width: 2,
          height: 360,
          background: `linear-gradient(${CREME}, ${DOURADO}, ${CREME})`,
        }}
      />

      {/* Texto */}
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          flex: 1,
          paddingLeft: 52,
          paddingRight: 48,
        }}
      >
        <div
          style={{
            display: "flex",
            alignSelf: "flex-start",
            padding: "10px 4px",
            borderTop: `2px solid ${DOURADO}`,
            borderBottom: `2px solid ${DOURADO}`,
            fontSize: 25,
            fontWeight: 700,
            letterSpacing: 4,
          }}
        >
          <span>CONGRESSO GEN 2 —&nbsp;</span>
          <span style={{ color: DOURADO }}>60 ANOS</span>
        </div>

        <div
          style={{
            display: "flex",
            flexDirection: "column",
            marginTop: 30,
            fontFamily: "Source Serif 4",
            fontWeight: 700,
            fontSize: 60,
            lineHeight: 1.05,
            letterSpacing: -1,
          }}
        >
          <span>Combine sua carona</span>
          <span style={{ color: VERMELHO }}>até a Mariápolis</span>
        </div>

        {/* pincelada dourada, como no convite */}
        <svg
          width="470"
          height="22"
          viewBox="0 0 470 22"
          style={{ marginTop: 14 }}
          aria-hidden="true"
        >
          <path
            d="M4 15 C 120 4, 300 2, 466 9 C 300 8, 140 11, 4 15 Z"
            fill={LARANJA}
            stroke={DOURADO}
            strokeWidth="3"
            strokeLinejoin="round"
          />
        </svg>

        <p
          style={{
            marginTop: 22,
            marginBottom: 0,
            fontSize: 28,
            fontWeight: 600,
            lineHeight: 1.3,
            color: CINZA,
          }}
        >
          Veja quem chega no mesmo aeroporto e horário que você e combine pelo
          WhatsApp.
        </p>

        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 22,
            marginTop: 34,
            fontSize: 23,
            fontWeight: 600,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <IconePino />
            Mariápolis Ginetta — SP
          </div>
          <div
            style={{
              display: "flex",
              width: 2,
              height: 32,
              background: DOURADO,
            }}
          />
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <IconeCalendario />
            20 a 22 de novembro de 2026
          </div>
        </div>
      </div>
    </div>,
    {
      ...size,
      fonts: [
        { name: "Source Serif 4", data: serif700, weight: 700 },
        { name: "Source Sans 3", data: sans600, weight: 600 },
        { name: "Source Sans 3", data: sans700, weight: 700 },
      ],
    },
  );
}

/** Ondas nos cantos e grades de pontos, como no convite. */
function Decoracao() {
  const pontos = (x0: number, y0: number) =>
    Array.from({ length: 16 }, (_, i) => ({
      cx: x0 + (i % 4) * 18,
      cy: y0 + Math.floor(i / 4) * 18,
    })).map(({ cx, cy }) => (
      <circle key={`${cx}-${cy}`} cx={cx} cy={cy} r="3.2" fill={DOURADO} />
    ));
  return (
    <svg
      width="1200"
      height="630"
      viewBox="0 0 1200 630"
      style={{ position: "absolute", top: 0, left: 0 }}
      aria-hidden="true"
    >
      <g fill="none" strokeWidth="3" strokeLinecap="round">
        <path
          d="M-20 170 C 50 150, 70 60, 150 30 S 250 -10, 290 -20"
          stroke={DOURADO}
        />
        <path
          d="M-20 200 C 70 175, 90 85, 175 55 S 280 10, 330 -20"
          stroke={LARANJA}
        />
        <path
          d="M-20 228 C 85 200, 115 110, 200 80 S 310 30, 370 -20"
          stroke={VERMELHO}
          opacity="0.7"
        />
        <path
          d="M1220 580 C 1180 590, 1160 615, 1120 630 S 1080 645, 1060 650"
          stroke={DOURADO}
        />
        <path
          d="M1220 556 C 1170 568, 1145 600, 1100 618 S 1040 642, 1015 650"
          stroke={LARANJA}
        />
        <path
          d="M1220 532 C 1160 546, 1130 585, 1080 606 S 1000 638, 970 650"
          stroke={VERMELHO}
          opacity="0.7"
        />
      </g>
      {pontos(1110, 34)}
      {pontos(36, 536)}
    </svg>
  );
}

function IconeSvg({ children }: { children: ReactNode }) {
  return (
    <svg
      width="30"
      height="30"
      viewBox="0 0 24 24"
      fill="none"
      stroke={DOURADO}
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {children}
    </svg>
  );
}

function IconePino() {
  return (
    <IconeSvg>
      <path d="M20 10c0 4.993-5.539 10.193-7.399 11.799a1 1 0 0 1-1.202 0C9.539 20.193 4 14.993 4 10a8 8 0 0 1 16 0" />
      <circle cx="12" cy="10" r="3" />
    </IconeSvg>
  );
}

function IconeCalendario() {
  return (
    <IconeSvg>
      <path d="M8 2v4" />
      <path d="M16 2v4" />
      <rect width="18" height="18" x="3" y="4" rx="2" />
      <path d="M3 10h18" />
      <path d="M8 14h.01" />
      <path d="M12 14h.01" />
      <path d="M16 14h.01" />
      <path d="M8 18h.01" />
      <path d="M12 18h.01" />
    </IconeSvg>
  );
}

function IconeCarro() {
  return (
    <svg
      width="26"
      height="26"
      viewBox="0 0 24 24"
      fill="none"
      stroke={DOURADO}
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="m21 8-2 2-1.5-3.7A2 2 0 0 0 15.646 5H8.4a2 2 0 0 0-1.903 1.257L5 10 3 8" />
      <path d="M7 14h.01" />
      <path d="M17 14h.01" />
      <rect width="18" height="8" x="3" y="10" rx="2" />
      <path d="M5 18v2" />
      <path d="M19 18v2" />
    </svg>
  );
}
