import { redirect } from "next/navigation";
import { AjudaSuporte } from "@/components/ajuda-suporte";
import { BotaoSair } from "@/components/auth/botao-sair";
import { Marca } from "@/components/marca";
import { relatarErro } from "@/lib/relatar-erro";
import { createClient } from "@/lib/supabase/server";
import {
  COLUNAS_VIAGEM,
  camposParaDestacar,
  VIAGEM_VAZIA,
  valoresDaLinha,
} from "@/lib/viagem/campos";
import { obterMinhaViagem, obterUsuarioId } from "@/lib/viagem/dados";
import { Onboarding } from "./onboarding";

export default async function BoasVindasPage() {
  const supabase = await createClient();
  const userId = await obterUsuarioId();

  const [viagem, { data: profile }] = await Promise.all([
    obterMinhaViagem(),
    supabase
      .from("profiles")
      .select("nome, telefone")
      .eq("id", userId)
      .maybeSingle(),
  ]);

  if (viagem?.confirmado_em) redirect("/proximos");

  // Registro da planilha com o mesmo telefone, ainda livre (ou já ligado a
  // esta conta, se a pessoa vinculou e não terminou de confirmar).
  const { data: registro, error } = profile
    ? await supabase
        .from("planilha_registros")
        .select(`id, campos_revisao, ${COLUNAS_VIAGEM}`)
        .eq("telefone", profile.telefone)
        .or(`user_id.is.null,user_id.eq.${userId}`)
        .limit(1)
        .maybeSingle()
    : { data: null, error: null };
  if (error) relatarErro("Erro ao buscar registro da planilha", error);

  const primeiroNome = profile?.nome.split(" ")[0];

  return (
    <main className="bg-amanhecer flex flex-1 flex-col">
      <div className="mx-auto flex w-full max-w-md flex-1 flex-col gap-6 px-4 pt-6 pb-10">
        <div className="flex items-center justify-between gap-2">
          <Marca />
          <BotaoSair />
        </div>
        <header className="grid gap-1.5 motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-2 motion-safe:duration-500">
          <p className="text-sm font-semibold tracking-wide text-primary uppercase">
            Último passo
          </p>
          <h1 className="text-[2rem] leading-tight font-extrabold">
            {primeiroNome ? `Boas-vindas, ${primeiroNome}!` : "Boas-vindas!"}
          </h1>
        </header>

        <Onboarding
          registro={
            registro
              ? {
                  id: registro.id,
                  valores: valoresDaLinha(registro),
                  destaques: camposParaDestacar(registro.campos_revisao),
                }
              : null
          }
          // viagem não confirmada sem registro (raro): retoma o que já havia
          valoresSemRegistro={
            viagem && !registro ? valoresDaLinha(viagem) : VIAGEM_VAZIA
          }
        />

        <AjudaSuporte className="mt-auto" />
      </div>
    </main>
  );
}
