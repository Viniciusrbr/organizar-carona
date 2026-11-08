"use client";

import * as Sentry from "@sentry/nextjs";
import { useEffect } from "react";
import { Button } from "@/components/ui/button";
import "./globals.css";

/** Erro que derrubou o layout raiz. Substitui o <html> inteiro. */
export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    Sentry.captureException(error);
  }, [error]);

  return (
    <html lang="pt-BR" className="h-full antialiased">
      <body className="flex min-h-full flex-col items-center justify-center gap-4 bg-background p-6 text-center text-foreground">
        <h1 className="text-xl font-semibold">Algo deu errado</h1>
        <p className="max-w-sm text-sm text-muted-foreground">
          Já fomos avisados do problema. Tente de novo; se continuar, feche e
          abra o app outra vez.
        </p>
        <Button size="lg" onClick={() => reset()}>
          Tentar de novo
        </Button>
      </body>
    </html>
  );
}
