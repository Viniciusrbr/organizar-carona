import { Analytics } from "@vercel/analytics/next";
import { SpeedInsights } from "@vercel/speed-insights/next";
import type { Metadata, Viewport } from "next";
import { Bricolage_Grotesque, Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const bricolage = Bricolage_Grotesque({
  variable: "--font-bricolage",
  subsets: ["latin"],
});

const DESCRICAO =
  "O app de caronas do Congresso Gen 2 foi encerrado. Obrigado a todos que combinaram a ida e a volta da Mariápolis Ginetta com a gente!";

export const metadata: Metadata = {
  // URL absoluta da imagem de prévia. Na Vercel, sem esta variável, o Next
  // usa o domínio de produção do projeto automaticamente.
  metadataBase: process.env.NEXT_PUBLIC_SITE_URL
    ? new URL(process.env.NEXT_PUBLIC_SITE_URL)
    : undefined,
  title: "Caronas — Congresso Gen 2",
  description: DESCRICAO,
  // Fora dos buscadores (ver também next.config.ts e robots.ts). Não afeta a
  // prévia do WhatsApp, que ignora essas diretivas.
  robots: {
    index: false,
    follow: false,
    noarchive: true,
    nosnippet: true,
    noimageindex: true,
    googleBot: { index: false, follow: false, noimageindex: true },
  },
  openGraph: {
    type: "website",
    locale: "pt_BR",
    siteName: "Caronas Gen 2",
    title: "Caronas do Congresso Gen 2 — 60 anos",
    description: DESCRICAO,
  },
  twitter: { card: "summary_large_image" },
  // iPhone: abre em tela cheia quando adicionado à Tela de Início
  appleWebApp: {
    capable: true,
    title: "Caronas Gen 2",
    statusBarStyle: "default",
  },
};

export const viewport: Viewport = {
  themeColor: "#fbf8f3",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="pt-BR"
      className={`${geistSans.variable} ${geistMono.variable} ${bricolage.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col">
        {children}
        <SpeedInsights />
        <Analytics />
      </body>
    </html>
  );
}
