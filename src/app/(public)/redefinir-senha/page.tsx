import Link from "next/link";
import { PaginaAuth } from "@/components/auth/pagina-auth";
import { buttonVariants } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/server";
import { RedefinirSenhaForm } from "./form";

export default async function RedefinirSenhaPage() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();

  if (!data?.claims) {
    return (
      <PaginaAuth
        titulo="Link expirado"
        descricao="Este link de recuperação expirou ou já foi usado."
      >
        <Link
          href="/recuperar-senha"
          className={buttonVariants({ size: "lg", className: "h-11 w-full" })}
        >
          Pedir um novo link
        </Link>
      </PaginaAuth>
    );
  }

  return (
    <PaginaAuth
      titulo="Criar nova senha"
      descricao="Escolha uma nova senha para sua conta."
    >
      <RedefinirSenhaForm />
    </PaginaAuth>
  );
}
