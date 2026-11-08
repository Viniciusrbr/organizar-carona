import Link from "next/link";
import type { ReactNode } from "react";
import { AjudaSuporte } from "@/components/ajuda-suporte";
import { Marca } from "@/components/marca";

export function PaginaAuth({
  titulo,
  descricao,
  children,
  rodape,
}: {
  titulo: string;
  descricao?: ReactNode;
  children: ReactNode;
  rodape?: ReactNode;
}) {
  return (
    <main className="bg-amanhecer flex flex-1 flex-col items-center px-4 pt-6 pb-10 sm:justify-center sm:pt-10">
      <div className="grid w-full max-w-sm gap-6">
        <Link
          href="/"
          className="justify-self-center rounded-xl outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
          aria-label="Caronas Gen 2, página inicial"
        >
          <Marca />
        </Link>

        <div className="overflow-hidden rounded-3xl border bg-card shadow-xl shadow-foreground/5 motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-2 motion-safe:duration-500">
          <div className="h-1.5 bg-linear-to-r from-chegada via-primary to-partida" />
          <div className="grid gap-6 p-6">
            <header className="grid gap-1.5">
              <h1 className="text-2xl font-bold">{titulo}</h1>
              {descricao && (
                <p className="text-sm text-pretty text-muted-foreground">
                  {descricao}
                </p>
              )}
            </header>
            {children}
          </div>
          {rodape && (
            <footer className="grid gap-2 border-t border-dashed bg-muted/60 px-6 py-4 text-center text-sm text-muted-foreground">
              {rodape}
            </footer>
          )}
        </div>
        <AjudaSuporte />
      </div>
    </main>
  );
}
