"use client";

import Link from "next/link";
import { useActionState } from "react";
import { Campo } from "@/components/auth/campo";
import { Mensagem } from "@/components/auth/mensagem";
import { Button } from "@/components/ui/button";
import { type EstadoForm, entrar } from "@/lib/auth/actions";

const inicial: EstadoForm = {};

export function LoginForm({ next }: { next?: string }) {
  const [estado, acao, enviando] = useActionState(entrar, inicial);

  return (
    <form action={acao} className="grid gap-4" noValidate>
      <Mensagem erro={estado.erro} />
      {next && <input type="hidden" name="next" value={next} />}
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
      <div className="grid gap-2">
        <Campo
          name="senha"
          label="Senha"
          type="password"
          autoComplete="current-password"
          required
          erro={estado.campos?.senha}
        />
        <Link
          href="/recuperar-senha"
          className="justify-self-end text-sm text-muted-foreground underline underline-offset-4"
        >
          Esqueci minha senha
        </Link>
      </div>
      <Button
        type="submit"
        size="lg"
        className="mt-1 h-12 text-base"
        disabled={enviando}
      >
        {enviando ? "Entrando..." : "Entrar"}
      </Button>
    </form>
  );
}
