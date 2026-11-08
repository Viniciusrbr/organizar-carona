"use client";

import { useActionState } from "react";
import { Campo } from "@/components/auth/campo";
import { Mensagem } from "@/components/auth/mensagem";
import { Button } from "@/components/ui/button";
import { type EstadoForm, redefinirSenha } from "@/lib/auth/actions";

const inicial: EstadoForm = {};

export function RedefinirSenhaForm() {
  const [estado, acao, enviando] = useActionState(redefinirSenha, inicial);

  return (
    <form action={acao} className="grid gap-4" noValidate>
      <Mensagem erro={estado.erro} />
      <Campo
        name="senha"
        label="Nova senha"
        type="password"
        autoComplete="new-password"
        required
        minLength={8}
        erro={estado.campos?.senha}
        ajuda="Pelo menos 8 caracteres."
      />
      <Campo
        name="confirmacao"
        label="Confirme a nova senha"
        type="password"
        autoComplete="new-password"
        required
        erro={estado.campos?.confirmacao}
      />
      <Button type="submit" size="lg" className="h-11" disabled={enviando}>
        {enviando ? "Salvando..." : "Salvar nova senha"}
      </Button>
    </form>
  );
}
