import Link from "next/link";
import { redirect } from "next/navigation";
import { AjudaSuporte } from "@/components/ajuda-suporte";
import { BotaoSair } from "@/components/auth/botao-sair";
import { AvisoInstalarApp } from "@/components/instalar-app";
import { Marca } from "@/components/marca";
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
      <header className="sticky top-0 z-10 border-b bg-background/85 backdrop-blur-lg">
        <div className="mx-auto flex w-full max-w-3xl items-center gap-4 px-4 py-2">
          <Link
            href="/proximos"
            aria-label="Caronas Gen 2, início"
            className="rounded-xl outline-none focus-visible:ring-3 focus-visible:ring-ring/50 md:mr-auto"
          >
            <Marca />
          </Link>
          <NavegacaoTopo />
          <div className="ml-auto md:ml-0">
            <BotaoSair />
          </div>
        </div>
      </header>
      {/* espaço para a barra inferior fixa no celular */}
      <div className="bg-amanhecer flex flex-1 flex-col pb-[calc(4rem+env(safe-area-inset-bottom))] md:pb-0">
        <AvisoInstalarApp />
        {children}
        <AjudaSuporte className="mx-auto w-full max-w-3xl px-4 pt-2 pb-6" />
      </div>
      <NavegacaoInferior />
    </>
  );
}
