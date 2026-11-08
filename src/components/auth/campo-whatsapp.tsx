"use client";

import { useState } from "react";
import { Campo } from "@/components/auth/campo";
import { EXEMPLO_TELEFONE, mascararTelefone } from "@/lib/telefone";

/** Campo de WhatsApp com máscara "(91) 98765-4321". */
export function CampoWhatsapp({
  valorInicial = "",
  erro,
}: {
  valorInicial?: string;
  erro?: string;
}) {
  const [valor, setValor] = useState(() => mascararTelefone(valorInicial));

  return (
    <Campo
      name="whatsapp"
      label="WhatsApp"
      type="tel"
      autoComplete="tel-national"
      inputMode="tel"
      placeholder={EXEMPLO_TELEFONE}
      required
      value={valor}
      onChange={(e) => {
        const digitado = e.target.value;
        const anterior = valor.replace(/\D/g, "");
        let proximo = mascararTelefone(digitado);
        // Apagar um caractere da máscara ("-", ")", espaço) não muda os
        // dígitos e a máscara o recolocaria: apaga o dígito anterior.
        if (
          digitado.length < valor.length &&
          proximo.replace(/\D/g, "") === anterior
        ) {
          proximo = mascararTelefone(anterior.slice(0, -1));
        }
        setValor(proximo);
      }}
      erro={erro}
      ajuda="Com DDD. Os outros participantes vão usar este número para combinar a carona."
    />
  );
}
