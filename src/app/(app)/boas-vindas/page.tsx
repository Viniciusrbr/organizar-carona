import { BotaoSair } from "@/components/auth/botao-sair";
import { createClient } from "@/lib/supabase/server";

// Placeholder: o onboarding (viagem / vincular registro da planilha) vem aqui.
export default async function BoasVindasPage() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const userId = data?.claims?.sub;

  const { data: profile } = userId
    ? await supabase
        .from("profiles")
        .select("nome")
        .eq("id", userId)
        .maybeSingle()
    : { data: null };

  const primeiroNome = profile?.nome.split(" ")[0];

  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col gap-6 px-4 py-10">
      <div className="grid gap-2">
        <h1 className="text-2xl font-semibold">
          {primeiroNome ? `Boas-vindas, ${primeiroNome}!` : "Boas-vindas!"}
        </h1>
        <p className="text-muted-foreground">
          Sua conta foi criada. Em breve você vai poder informar sua chegada e
          partida e encontrar caronas.
        </p>
      </div>
      <div>
        <BotaoSair />
      </div>
    </main>
  );
}
