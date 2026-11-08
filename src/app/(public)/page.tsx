import { cn } from "cn";
import { Info } from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { buttonVariants } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/server";

const PASSOS = [
  {
    titulo: "Crie sua conta",
    texto: "Com nome, e-mail e WhatsApp. Leva um minuto.",
  },
  {
    titulo: "Confirme seu voo",
    texto: "Diga onde e quando você chega e de onde parte na volta.",
  },
  {
    titulo: "Chame no WhatsApp quem chega junto",
    texto:
      "Veja quem está no mesmo aeroporto, perto do seu horário, e combine.",
  },
];

export default async function LandingPage() {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getClaims();
  const userId = auth?.claims?.sub;

  // Logado: quem confirmou vai direto para o app; quem não confirmou vê a
  // landing com um botão para continuar o onboarding.
  let logado = false;
  if (userId) {
    const { data: viagem } = await supabase
      .from("viagens")
      .select("confirmado_em")
      .eq("user_id", userId)
      .maybeSingle();
    if (viagem?.confirmado_em) redirect("/proximos");
    logado = true;
  }

  const { data: total, error } = await supabase.rpc("contar_participantes");
  if (error) console.error("Erro em contar_participantes", error);

  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col gap-8 px-4 py-10 sm:py-16">
      <header className="grid gap-3">
        <h1 className="text-3xl leading-tight font-bold tracking-tight text-balance">
          Caronas — Congresso Gen 2
        </h1>
        <p className="text-lg text-pretty text-muted-foreground">
          Encontre quem chega e sai pelo mesmo aeroporto que você, perto do seu
          horário, e combine a ida e a volta da Mariápolis Ginetta.
        </p>
      </header>

      {typeof total === "number" && total > 0 && (
        <p className="flex items-baseline gap-2 rounded-xl bg-muted px-4 py-3">
          <span className="text-3xl font-bold tabular-nums">
            {total.toLocaleString("pt-BR")}
          </span>
          <span className="text-muted-foreground">
            {total === 1
              ? "pessoa já está na lista"
              : "pessoas já estão na lista"}
          </span>
        </p>
      )}

      <div className="grid gap-3">
        {logado ? (
          <Link
            href="/boas-vindas"
            className={cn(buttonVariants({ size: "lg" }), "h-12 text-base")}
          >
            Continuar e confirmar minha viagem
          </Link>
        ) : (
          <>
            <Link
              href="/cadastro"
              className={cn(buttonVariants({ size: "lg" }), "h-12 text-base")}
            >
              Criar conta
            </Link>
            <Link
              href="/login"
              className={cn(
                buttonVariants({ variant: "outline", size: "lg" }),
                "h-12 text-base",
              )}
            >
              Já tenho conta
            </Link>
          </>
        )}
      </div>

      <p className="flex gap-3 rounded-xl border p-4 text-sm">
        <Info className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden />
        <span>
          Se você respondeu o formulário de chegadas e partidas, seus dados já
          estão aqui; é só confirmar.
        </span>
      </p>

      <section aria-labelledby="como-funciona" className="grid gap-4">
        <h2 id="como-funciona" className="text-lg font-semibold">
          Como funciona
        </h2>
        <ol className="grid gap-4">
          {PASSOS.map((passo, i) => (
            <li key={passo.titulo} className="flex gap-3">
              <span
                className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary text-sm font-semibold text-primary-foreground"
                aria-hidden
              >
                {i + 1}
              </span>
              <div className="grid gap-0.5 pt-1">
                <p className="font-medium">{passo.titulo}</p>
                <p className="text-sm text-muted-foreground">{passo.texto}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>
    </main>
  );
}
