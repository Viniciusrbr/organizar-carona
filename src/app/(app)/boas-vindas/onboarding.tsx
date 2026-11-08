"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { ViagemForm } from "@/components/viagem-form";
import { confirmarViagem } from "@/lib/viagem/actions";
import type { ValoresViagem } from "@/lib/viagem/campos";

type Props = {
  registro: {
    id: number;
    valores: ValoresViagem;
    destaques: string[];
  } | null;
  /** Valores quando não há registro ou a pessoa diz que não são dela. */
  valoresSemRegistro: ValoresViagem;
};

export function Onboarding({ registro, valoresSemRegistro }: Props) {
  // O mesmo telefone pode ter sido usado por mais de uma pessoa na planilha,
  // então dá para recusar os dados (sem vincular nada).
  const [usarRegistro, setUsarRegistro] = useState(registro !== null);
  const comRegistro = registro !== null && usarRegistro;

  return (
    <div className="grid gap-6">
      {comRegistro ? (
        <div className="grid gap-3">
          <p className="text-base">
            Acho que já temos algumas informações sobre você! Precisamos que
            você confirme.
          </p>
          <p className="text-sm text-muted-foreground">
            Encontramos estes dados na planilha de inscrição de caronas. Corrija
            o que for preciso e confirme no fim da página.
          </p>
          <Button
            type="button"
            variant="outline"
            className="h-11 justify-self-start"
            onClick={() => setUsarRegistro(false)}
          >
            Esses dados não são meus
          </Button>
        </div>
      ) : (
        <div className="grid gap-3">
          <p className="text-base">
            Conte pra gente como você vai chegar e sair.
          </p>
          {registro && (
            <Button
              type="button"
              variant="link"
              className="h-auto justify-self-start p-0"
              onClick={() => setUsarRegistro(true)}
            >
              Voltar para os dados da planilha
            </Button>
          )}
        </div>
      )}

      <ViagemForm
        // remonta ao trocar, para reiniciar os valores e os erros
        key={comRegistro ? "registro" : "vazio"}
        acao={confirmarViagem}
        valoresIniciais={comRegistro ? registro.valores : valoresSemRegistro}
        destaques={comRegistro ? registro.destaques : []}
        textoBotao="Confirmar minha viagem"
        textoEnviando="Confirmando..."
      >
        {comRegistro && (
          <input type="hidden" name="registro_id" value={registro.id} />
        )}
      </ViagemForm>
    </div>
  );
}
