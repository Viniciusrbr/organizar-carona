"use client";

import { UserRoundCheck } from "lucide-react";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { reivindicarRegistro } from "@/lib/participantes/actions";

/**
 * Botão discreto nos cards de origem planilha: a pessoa pode reconhecer o
 * próprio registro (ex.: cadastrou outro telefone). Pede confirmação antes.
 */
export function BotaoEsteSouEu({ registroId }: { registroId: number }) {
  const [confirmando, setConfirmando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [enviando, iniciar] = useTransition();

  if (!confirmando) {
    return (
      <div className="grid gap-1 text-center">
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="justify-self-center text-muted-foreground"
          onClick={() => {
            setErro(null);
            setConfirmando(true);
          }}
        >
          <UserRoundCheck aria-hidden />
          Este sou eu
        </Button>
        {erro && (
          <p role="alert" className="text-sm text-destructive">
            {erro}
          </p>
        )}
      </div>
    );
  }

  return (
    <div
      role="alertdialog"
      aria-labelledby={`este-sou-eu-${registroId}`}
      className="grid gap-3 rounded-xl border bg-muted/60 p-3"
    >
      <p id={`este-sou-eu-${registroId}`} className="text-sm">
        Esse registro da planilha é seu? Ele vai sair da lista e ficam valendo
        os dados que você confirmou no app.
      </p>
      <div className="grid grid-cols-2 gap-2">
        <Button
          type="button"
          variant="outline"
          className="h-10"
          disabled={enviando}
          onClick={() => setConfirmando(false)}
        >
          Cancelar
        </Button>
        <Button
          type="button"
          className="h-10"
          disabled={enviando}
          onClick={() =>
            iniciar(async () => {
              const r = await reivindicarRegistro(registroId);
              // sucesso: a página revalida e o card some da lista
              if (!r.ok) {
                setErro(r.erro);
                setConfirmando(false);
              }
            })
          }
        >
          {enviando ? "Confirmando..." : "Sim, sou eu"}
        </Button>
      </div>
    </div>
  );
}
