"use client";

import { useActionState } from "react";
import { Campo } from "@/components/auth/campo";
import { Mensagem } from "@/components/auth/mensagem";
import { Button } from "@/components/ui/button";
import { type EstadoForm, recuperarSenha } from "@/lib/auth/actions";

const inicial: EstadoForm = {};

export function RecuperarSenhaForm({ erroInicial }: { erroInicial?: string }) {
  const [estado, acao, enviando] = useActionState(recuperarSenha, {
    ...inicial,
    erro: erroInicial,
  });

  if (estado.sucesso) return <Mensagem sucesso={estado.sucesso} />;

  return (
    <form action={acao} className="grid gap-4" noValidate>
      <Mensagem erro={estado.erro} />
      <Campo
        name="email"
        label="E-mail"
        type="email"
        autoComplete="email"
        inputMode="email"
        required
        defaultValue={estado.valores?.email}
        erro={estado.campos?.email}
      />
      <Button type="submit" size="lg" className="h-11" disabled={enviando}>
        {enviando ? "Enviando..." : "Enviar link"}
      </Button>
    </form>
  );
}
