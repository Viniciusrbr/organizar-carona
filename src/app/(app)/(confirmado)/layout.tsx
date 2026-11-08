import Link from "next/link";
import { redirect } from "next/navigation";
import { BotaoSair } from "@/components/auth/botao-sair";
import { NavegacaoInferior, NavegacaoTopo } from "@/components/navegacao-app";
import { obterMinhaViagem } from "@/lib/viagem/dados";

/**
 * Rotas que exigem viagem confirmada. Quem ainda não confirmou vai para o
 * onboarding (/boas-vindas, que fica fora deste grupo).
 */
export default async function ConfirmadoLayout({ children }: LayoutProps<"/">) {
  const viagem = await obterMinhaViagem();
  if (!viagem?.confirmado_em) redirect("/boas-vindas");

  return (
    <>
      <header className="sticky top-0 z-10 border-b bg-background/95 backdrop-blur">
        <div className="mx-auto flex w-full max-w-3xl items-center gap-4 px-4 py-2">
          <Link href="/proximos" className="font-semibold md:mr-2">
            Caronas Gen 2
          </Link>
          <NavegacaoTopo />
          <div className="ml-auto">
            <BotaoSair />
          </div>
        </div>
      </header>
      {/* espaço para a barra inferior fixa no celular */}
      <div className="flex flex-1 flex-col pb-[calc(4rem+env(safe-area-inset-bottom))] md:pb-0">
        {children}
      </div>
      <NavegacaoInferior />
    </>
  );
}
