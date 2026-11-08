"use client";

import { useActionState } from "react";
import { Campo } from "@/components/auth/campo";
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
      <Campo
        name="whatsapp"
        label="WhatsApp"
        type="tel"
        autoComplete="tel"
        inputMode="tel"
        placeholder="(11) 99999-8888"
        required
        defaultValue={estado.valores?.whatsapp}
        erro={estado.campos?.whatsapp}
        ajuda="Com DDD. Os outros participantes vão usar este número para combinar a carona."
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
