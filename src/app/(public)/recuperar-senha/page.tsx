import Link from "next/link";
import { PaginaAuth } from "@/components/auth/pagina-auth";
import { RecuperarSenhaForm } from "./form";

const ERROS: Record<string, string> = {
  "link-invalido":
    "O link de recuperação expirou ou já foi usado. Peça um novo abaixo.",
  "outro-navegador":
    "Abra o link do e-mail no mesmo navegador (e no mesmo aparelho) em que você pediu a recuperação de senha. Se preferir, peça um novo link abaixo, por este navegador.",
};

export default async function RecuperarSenhaPage({
  searchParams,
}: PageProps<"/recuperar-senha">) {
  const { erro } = await searchParams;
  const erroInicial = typeof erro === "string" ? ERROS[erro] : undefined;

  return (
    <PaginaAuth
      titulo="Recuperar senha"
      descricao="Informe o e-mail do cadastro. Vamos enviar um link para você criar uma nova senha."
      rodape={
        <Link
          href="/login"
          className="font-medium text-foreground underline underline-offset-4"
        >
          Voltar para o login
        </Link>
      }
    >
      <RecuperarSenhaForm erroInicial={erroInicial} />
    </PaginaAuth>
  );
}
