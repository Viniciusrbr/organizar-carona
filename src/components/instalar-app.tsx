"use client";

import { cn } from "cn";
import {
  Download,
  EllipsisVertical,
  Share,
  Smartphone,
  SquarePlus,
  X,
} from "lucide-react";
import { useState, useSyncExternalStore } from "react";
import { Button } from "@/components/ui/button";

/**
 * Convite para instalar o site como app (PWA).
 * - Chrome/Android (e Edge): guarda o evento `beforeinstallprompt` e mostra
 *   um botão que abre o diálogo nativo de instalação.
 * - iPhone/iPad: não há diálogo; mostra o passo a passo do Safari.
 * - Android sem o evento (outros navegadores): dica pelo menu do navegador.
 * - Já instalado (aberto como app) ou computador: não mostra nada.
 */

type BeforeInstallPromptEvent = Event & {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

type Modo = "oculto" | "botao" | "ios" | "android-menu";

// Estado no módulo (e não no componente): o evento dispara uma vez por
// carregamento, antes ou depois do componente montar, e precisa sobreviver
// à navegação entre páginas.
let evento: BeforeInstallPromptEvent | null = null;
let instalado = false;
// Dá tempo ao Chrome de disparar o evento antes de cair na dica do menu.
let esperouEvento = false;
const ouvintes = new Set<() => void>();
const avisar = () => {
  for (const ouvinte of ouvintes) ouvinte();
};

if (typeof window !== "undefined") {
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    evento = e as BeforeInstallPromptEvent;
    avisar();
  });
  window.addEventListener("appinstalled", () => {
    evento = null;
    instalado = true;
    avisar();
  });
  setTimeout(() => {
    esperouEvento = true;
    avisar();
  }, 3000);
}

function assinar(ouvinte: () => void) {
  ouvintes.add(ouvinte);
  return () => {
    ouvintes.delete(ouvinte);
  };
}

function abertoComoApp() {
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  );
}

function lerModo(): Modo {
  if (instalado || abertoComoApp()) return "oculto";
  if (evento) return "botao";
  const ua = navigator.userAgent;
  // iPadOS se apresenta como Mac; a tela de toque denuncia
  const ios =
    /iPhone|iPad|iPod/.test(ua) ||
    (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
  if (ios) return "ios";
  if (/Android/i.test(ua) && esperouEvento) return "android-menu";
  return "oculto";
}

function useModoInstalacao() {
  return useSyncExternalStore(assinar, lerModo, () => "oculto" as const);
}

async function instalar() {
  if (!evento) return;
  const atual = evento;
  // o evento só pode ser usado uma vez
  evento = null;
  avisar();
  await atual.prompt();
}

/** Instruções/botão conforme o aparelho. */
function Acao({ modo }: { modo: Exclude<Modo, "oculto"> }) {
  if (modo === "botao") {
    return (
      <Button size="lg" className="h-11 w-full text-base" onClick={instalar}>
        <Download aria-hidden />
        Instalar o app
      </Button>
    );
  }
  if (modo === "ios") {
    return (
      <ol className="grid gap-2 text-sm">
        <li className="flex items-center gap-2">
          <Passo n={1} />
          <span>
            Toque em <strong className="font-semibold">Compartilhar</strong>{" "}
            <Share
              className="inline size-4 align-text-bottom text-primary"
              aria-label="(ícone de quadrado com seta para cima)"
            />
          </span>
        </li>
        <li className="flex items-center gap-2">
          <Passo n={2} />
          <span>
            Escolha{" "}
            <strong className="font-semibold">
              Adicionar à Tela de Início
            </strong>{" "}
            <SquarePlus
              className="inline size-4 align-text-bottom text-primary"
              aria-hidden
            />
          </span>
        </li>
        <li className="pl-8 text-xs text-muted-foreground">
          Não achou a opção? Abra este link no Safari.
        </li>
      </ol>
    );
  }
  return (
    <p className="text-sm">
      Abra o menu do navegador{" "}
      <EllipsisVertical
        className="inline size-4 align-text-bottom text-primary"
        aria-label="(três pontinhos)"
      />{" "}
      e toque em <strong className="font-semibold">Instalar app</strong> ou{" "}
      <strong className="font-semibold">Adicionar à tela inicial</strong>.
    </p>
  );
}

function Passo({ n }: { n: number }) {
  return (
    <span
      className="flex size-6 shrink-0 items-center justify-center rounded-full bg-primary/12 text-xs font-bold text-primary"
      aria-hidden
    >
      {n}
    </span>
  );
}

/** Cartão fixo da tela inicial. */
export function CartaoInstalarApp({ className }: { className?: string }) {
  const modo = useModoInstalacao();
  if (modo === "oculto") return null;

  return (
    <section
      aria-labelledby="instalar-app"
      className={cn(
        "grid gap-3 rounded-2xl border bg-card p-4 shadow-sm",
        className,
      )}
    >
      <div className="flex items-start gap-3">
        <span
          className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary"
          aria-hidden
        >
          <Smartphone className="size-5" />
        </span>
        <div className="grid gap-0.5">
          <h2 id="instalar-app" className="font-semibold">
            Tenha o app no seu celular
          </h2>
          <p className="text-sm text-muted-foreground">
            Fica na tela inicial e abre direto, sem procurar o link.
          </p>
        </div>
      </div>
      <Acao modo={modo} />
    </section>
  );
}

// Quem fecha o aviso não o vê de novo por um tempo.
const CHAVE_DISPENSA = "instalar-app-dispensado-em";
const DIAS_DISPENSA = 7;

function lerDispensado() {
  try {
    const em = Number(localStorage.getItem(CHAVE_DISPENSA));
    return em > 0 && Date.now() - em < DIAS_DISPENSA * 24 * 60 * 60 * 1000;
  } catch {
    return false;
  }
}

const assinarNada = () => () => {};

/** Aviso que pode ser fechado, no topo das telas do app. */
export function AvisoInstalarApp() {
  const modo = useModoInstalacao();
  const dispensadoAntes = useSyncExternalStore(
    assinarNada,
    lerDispensado,
    () => true,
  );
  const [fechado, setFechado] = useState(false);

  if (modo === "oculto" || dispensadoAntes || fechado) return null;

  function fechar() {
    setFechado(true);
    try {
      localStorage.setItem(CHAVE_DISPENSA, String(Date.now()));
    } catch {
      // sem localStorage (aba anônima etc.): fecha só nesta visita
    }
  }

  return (
    <div className="mx-auto w-full max-w-3xl px-4 pt-4">
      <section
        aria-labelledby="aviso-instalar-app"
        className="relative grid gap-3 rounded-2xl border border-primary/20 bg-card p-4 pr-12 shadow-sm motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-top-2"
      >
        <Button
          variant="ghost"
          size="icon"
          className="absolute top-2 right-2"
          onClick={fechar}
          aria-label="Fechar aviso de instalação"
        >
          <X />
        </Button>
        <div className="flex items-center gap-3">
          <Smartphone className="size-5 shrink-0 text-primary" aria-hidden />
          <h2 id="aviso-instalar-app" className="font-semibold">
            Instale o app no celular
          </h2>
        </div>
        <Acao modo={modo} />
      </section>
    </div>
  );
}
