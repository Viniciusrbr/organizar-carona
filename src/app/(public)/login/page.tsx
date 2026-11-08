import Link from "next/link";
import { redirect } from "next/navigation";
import { PaginaAuth } from "@/components/auth/pagina-auth";
import { caminhoSeguro } from "@/lib/auth/rotas";
import { createClient } from "@/lib/supabase/server";
import { LoginForm } from "./form";

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const { next } = await searchParams;
  const destino = typeof next === "string" ? caminhoSeguro(next) : undefined;

  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (data?.claims) redirect(caminhoSeguro(destino));

  return (
    <PaginaAuth
      titulo="Entrar"
      descricao="Use o e-mail e a senha do seu cadastro."
      rodape={
        <p>
          Ainda não tem conta?{" "}
          <Link
            href="/cadastro"
            className="font-medium text-foreground underline underline-offset-4"
          >
            Criar conta
          </Link>
        </p>
      }
    >
      <LoginForm next={destino} />
    </PaginaAuth>
  );
}
