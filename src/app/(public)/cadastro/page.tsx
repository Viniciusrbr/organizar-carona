import Link from "next/link";
import { redirect } from "next/navigation";
import { PaginaAuth } from "@/components/auth/pagina-auth";
import { ROTA_INICIAL_APP } from "@/lib/auth/rotas";
import { createClient } from "@/lib/supabase/server";
import { CadastroForm } from "./form";

export default async function CadastroPage() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (data?.claims) redirect(ROTA_INICIAL_APP);

  return (
    <PaginaAuth
      titulo="Criar conta"
      descricao="Cadastre-se para encontrar quem chega e sai no mesmo horário que você."
      rodape={
        <p>
          Já tem conta?{" "}
          <Link
            href="/login"
            className="font-medium text-foreground underline underline-offset-4"
          >
            Entrar
          </Link>
        </p>
      }
    >
      <CadastroForm />
    </PaginaAuth>
  );
}
