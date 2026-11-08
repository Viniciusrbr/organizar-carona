"use client";

import { useActionState } from "react";
import { Campo } from "@/components/auth/campo";
import { CampoWhatsapp } from "@/components/auth/campo-whatsapp";
import { Mensagem } from "@/components/auth/mensagem";
import { Button } from "@/components/ui/button";
import { cadastrar, type EstadoForm } from "@/lib/auth/actions";

const inicial: EstadoForm = {};

export function CadastroForm() {
  const [estado, acao, enviando] = useActionState(cadastrar, inicial);

  return (
    <form action={acao} className="grid gap-4" noValidate>
      <Mensagem erro={estado.erro} />
      <Campo
        name="nome"
        label="Nome"
        autoComplete="name"
        required
        defaultValue={estado.valores?.nome}
        erro={estado.campos?.nome}
      />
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
      <CampoWhatsapp
        valorInicial={estado.valores?.whatsapp}
        erro={estado.campos?.whatsapp}
      />
      <Campo
        name="senha"
        label="Senha"
        type="password"
        autoComplete="new-password"
        required
        minLength={8}
        erro={estado.campos?.senha}
        ajuda="Pelo menos 8 caracteres."
      />
      <Button
        type="submit"
        size="lg"
        className="mt-1 h-12 text-base"
        disabled={enviando}
      >
        {enviando ? "Criando conta..." : "Criar conta"}
      </Button>
    </form>
  );
}
