import { cn } from "cn";
import { Info, Plane } from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AjudaSuporte } from "@/components/ajuda-suporte";
import { CartaoInstalarApp } from "@/components/instalar-app";
import { Marca } from "@/components/marca";
import { Perfuracao } from "@/components/perfuracao";
import { buttonVariants } from "@/components/ui/button";
import { relatarErro } from "@/lib/relatar-erro";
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
  if (error) relatarErro("Erro em contar_participantes", error);

  return (
    <main className="bg-amanhecer flex flex-1 flex-col">
      <div className="mx-auto flex w-full max-w-md flex-1 flex-col gap-8 px-4 pt-6 pb-12 sm:pt-10">
        <Marca />

        <header className="grid gap-4 motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-2 motion-safe:duration-500">
          <p className="justify-self-start rounded-full border border-primary/20 bg-primary/8 px-3 py-1 text-xs font-semibold tracking-wide text-primary uppercase">
            Congresso Gen 2 · Mariápolis Ginetta
          </p>
          <h1 className="text-[2.5rem] leading-[1.05] font-extrabold text-balance">
            Ninguém precisa chegar{" "}
            <span className="text-primary">sozinho.</span>
          </h1>
          <p className="text-lg text-pretty text-muted-foreground">
            Encontre quem chega e sai pelo mesmo aeroporto que você, perto do
            seu horário, e combine a ida e a volta da Mariápolis Ginetta.
          </p>
        </header>

        <CartaoIlustrativo />

        <div className="grid gap-3">
          {logado ? (
            <Link
              href="/boas-vindas"
              className={cn(buttonVariants({ size: "lg" }), "h-13 text-base")}
            >
              Continuar e confirmar minha viagem
            </Link>
          ) : (
            <>
              <Link
                href="/cadastro"
                className={cn(buttonVariants({ size: "lg" }), "h-13 text-base")}
              >
                Criar conta
              </Link>
              <Link
                href="/login"
                className={cn(
                  buttonVariants({ variant: "outline", size: "lg" }),
                  "h-13 text-base",
                )}
              >
                Já tenho conta
              </Link>
            </>
          )}
          {typeof total === "number" && total > 0 && (
            <p className="flex items-center justify-center gap-2 pt-1 text-sm text-muted-foreground">
              <span className="relative flex size-2" aria-hidden>
                <span className="absolute inline-flex size-full rounded-full bg-whatsapp opacity-60 motion-safe:animate-ping" />
                <span className="relative inline-flex size-2 rounded-full bg-whatsapp" />
              </span>
              <span>
                <strong className="font-semibold text-foreground tabular-nums">
                  {total.toLocaleString("pt-BR")}
                </strong>{" "}
                {total === 1
                  ? "pessoa já está na lista"
                  : "pessoas já estão na lista"}
              </span>
            </p>
          )}
        </div>

        <CartaoInstalarApp />

        <p className="flex gap-3 rounded-2xl border border-chegada/20 bg-chegada-suave p-4 text-sm text-foreground">
          <Info className="mt-0.5 size-4 shrink-0 text-chegada" aria-hidden />
          <span>
            Se você respondeu o formulário de chegadas e partidas, seus dados já
            estão aqui; é só confirmar.
          </span>
        </p>

        <section aria-labelledby="como-funciona" className="grid gap-5">
          <h2 id="como-funciona" className="text-xl font-bold">
            Como funciona
          </h2>
          <ol className="relative grid gap-6">
            {/* rota tracejada ligando os passos */}
            <span
              className="absolute top-5 bottom-5 left-4.75 border-l-2 border-dashed border-primary/30"
              aria-hidden
            />
            {PASSOS.map((passo, i) => (
              <li key={passo.titulo} className="relative flex gap-4">
                <span
                  className="flex size-10 shrink-0 items-center justify-center rounded-full border-4 border-background bg-primary font-heading text-base font-bold text-primary-foreground"
                  aria-hidden
                >
                  {i + 1}
                </span>
                <div className="grid gap-0.5 pt-1.5">
                  <p className="font-semibold">{passo.titulo}</p>
                  <p className="text-sm text-muted-foreground">{passo.texto}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>

        <AjudaSuporte className="mt-auto" />
      </div>
    </main>
  );
}

/** Cartão de embarque decorativo: GRU → Mariápolis. */
function CartaoIlustrativo() {
  return (
    <div
      aria-hidden
      className="relative -rotate-1 overflow-hidden rounded-3xl border bg-card shadow-xl shadow-foreground/5 motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-4 motion-safe:delay-150 motion-safe:duration-700 motion-safe:fill-mode-backwards"
    >
      <div className="flex items-center justify-between bg-foreground px-5 py-2.5 text-[0.7rem] font-semibold tracking-[0.2em] text-background uppercase">
        <span>Cartão de carona</span>
        <span className="text-partida-suave dark:text-primary-foreground">
          Gen 2
        </span>
      </div>
      <div className="grid grid-cols-[auto_1fr_auto] items-center gap-3 px-5 pt-5 pb-3">
        <div>
          <p className="font-mono text-4xl font-bold tracking-tight">GRU</p>
          <p className="text-xs text-muted-foreground">Guarulhos</p>
        </div>
        <div className="relative flex items-center">
          <span className="w-full border-t-2 border-dashed border-primary/40" />
          <Plane
            className="absolute left-1/2 size-6 -translate-x-1/2 rotate-45 fill-primary text-primary motion-safe:animate-flutuar"
            strokeWidth={1.5}
          />
        </div>
        <div className="text-right">
          <p className="font-mono text-4xl font-bold tracking-tight">MAR</p>
          <p className="text-xs text-muted-foreground">Mariápolis</p>
        </div>
      </div>
      <Perfuracao furo="bg-background" />
      <dl className="grid grid-cols-3 gap-2 px-5 pt-2 pb-5 text-xs">
        <div>
          <dt className="text-muted-foreground uppercase">Chegada</dt>
          <dd className="font-mono text-base font-semibold">13:10</dd>
        </div>
        <div>
          <dt className="text-muted-foreground uppercase">Mês</dt>
          <dd className="font-mono text-base font-semibold">NOV</dd>
        </div>
        <div className="text-right">
          <dt className="text-muted-foreground uppercase">Lugares</dt>
          <dd className="font-mono text-base font-semibold text-whatsapp">
            +3 juntos
          </dd>
        </div>
      </dl>
    </div>
  );
}
