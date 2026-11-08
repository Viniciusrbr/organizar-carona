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
      <div className="grid gap-2">
        <label
          htmlFor="campo-aceite"
          className="flex cursor-pointer items-start gap-3 text-sm leading-snug"
        >
          <input
            id="campo-aceite"
            name="aceite"
            type="checkbox"
            required
            defaultChecked={estado.valores?.aceite === "on"}
            aria-invalid={estado.campos?.aceite ? true : undefined}
            aria-describedby={
              estado.campos?.aceite ? "campo-aceite-erro" : undefined
            }
            className="mt-0.5 size-5 shrink-0 accent-primary"
          />
          <span>
            Concordo que meu nome, WhatsApp e informações de viagem fiquem
            visíveis para outros participantes do Congresso Gen 2,
            exclusivamente para organizar caronas.
          </span>
        </label>
        {estado.campos?.aceite && (
          <p
            id="campo-aceite-erro"
            className="text-sm font-medium text-destructive"
          >
            {estado.campos.aceite}
          </p>
        )}
      </div>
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
