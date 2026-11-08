import { redirect } from "next/navigation";
import { ViagemForm } from "@/components/viagem-form";
import { atualizarViagem } from "@/lib/viagem/actions";
import { valoresDaLinha } from "@/lib/viagem/campos";
import { obterMinhaViagem } from "@/lib/viagem/dados";

export default async function MinhaViagemPage() {
  // já garantida pelo layout; o cache evita consultar de novo
  const viagem = await obterMinhaViagem();
  if (!viagem?.confirmado_em) redirect("/boas-vindas");

  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col gap-6 px-4 py-6">
      <header className="grid gap-1">
        <h1 className="text-3xl font-extrabold">Minha viagem</h1>
        <p className="text-muted-foreground">
          Mudou o voo ou o horário? Atualize aqui para encontrar as caronas
          certas.
        </p>
      </header>
      <ViagemForm
        acao={atualizarViagem}
        valoresIniciais={valoresDaLinha(viagem)}
        textoBotao="Salvar alterações"
        textoEnviando="Salvando..."
      />
    </main>
  );
}
