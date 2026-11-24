import { CircleCheck, Heart, Plane, ShieldCheck } from "lucide-react";
import type { Metadata } from "next";
import { Marca } from "@/components/marca";
import { Perfuracao } from "@/components/perfuracao";

/**
 * Página de encerramento (o app foi desligado depois do congresso).
 * Totalmente estática: sem Supabase, sem sessão, sem dados pessoais. O proxy
 * redireciona qualquer outra rota para cá (ver src/proxy.ts).
 */
export const dynamic = "force-static";

export const metadata: Metadata = {
  title: "Obrigado! — Caronas Gen 2",
};

/** Números finais, fixos: os dados de origem já foram apagados. */
const NUMEROS = [
  { valor: 101, rotulo: "pessoas cadastradas" },
  { valor: 88, rotulo: "viagens confirmadas" },
  { valor: 158, rotulo: "contatos iniciados pelo app" },
];

export default function EncerramentoPage() {
  return (
    <main className="bg-amanhecer flex flex-1 flex-col">
      <div className="mx-auto flex w-full max-w-md flex-1 flex-col gap-8 px-4 pt-6 pb-12 sm:pt-10">
        <Marca />

        <header className="grid gap-4 motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-2 motion-safe:duration-500">
          <p className="justify-self-start rounded-full border border-primary/20 bg-primary/8 px-3 py-1 text-xs font-semibold tracking-wide text-primary uppercase">
            Congresso Gen 2 · Mariápolis Ginetta
          </p>
          <h1 className="text-[2.25rem] leading-[1.08] font-extrabold text-balance sm:text-[2.5rem]">
            Obrigado por organizar as caronas{" "}
            <span className="text-primary">com a gente!</span>
          </h1>
          <p className="text-lg text-pretty text-muted-foreground">
            A cada participante do Congresso Gen 2 que usou o app para combinar
            a ida e a volta da Mariápolis Ginetta: muito obrigado. Foi bonito
            ver tanta gente dividindo o caminho entre o aeroporto e o encontro.
          </p>
        </header>

        <CartaoResumo />

        <section
          aria-labelledby="dados-apagados"
          className="grid gap-3 rounded-3xl border border-whatsapp/25 bg-card p-5 shadow-sm shadow-foreground/3"
        >
          <h2
            id="dados-apagados"
            className="flex items-center gap-2.5 text-xl font-bold"
          >
            <span
              className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-whatsapp/12 text-whatsapp"
              aria-hidden
            >
              <ShieldCheck className="size-5" />
            </span>
            Seus dados foram apagados
          </h2>
          <div className="grid gap-3 text-pretty text-foreground/90">
            <p>
              A autorização dada no formulário servia exclusivamente para
              organizar as caronas do congresso. Por isso, em{" "}
              <strong className="font-semibold text-foreground">
                24/11/2026
              </strong>
              , todos os dados pessoais dos participantes (nome, telefone,
              e-mail, horários e informações de viagem) foram apagados
              definitivamente.
            </p>
            <p>
              Nada foi guardado nem compartilhado. Ficaram apenas os números
              totais mostrados acima, que não identificam ninguém.
            </p>
            <p className="rounded-2xl bg-muted px-4 py-3 text-sm text-muted-foreground">
              A planilha original do formulário de chegadas e partidas é
              administrada pela organização do congresso. Dúvidas sobre ela
              podem ser tratadas diretamente com a organização.
            </p>
          </div>
        </section>

        <p className="mt-auto flex items-center justify-center gap-2 pt-2 font-heading text-2xl font-bold text-primary">
          Até o próximo encontro!
          <Heart className="size-5 fill-primary" aria-hidden />
        </p>
      </div>
    </main>
  );
}

/** Cartão de embarque com os números finais. */
function CartaoResumo() {
  return (
    <section
      aria-labelledby="numeros-finais"
      className="relative overflow-hidden rounded-3xl border bg-card shadow-xl shadow-foreground/5 motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-4 motion-safe:delay-150 motion-safe:duration-700 motion-safe:fill-mode-backwards"
    >
      <div className="flex items-center justify-between bg-foreground px-5 py-2.5 text-[0.7rem] font-semibold tracking-[0.2em] text-background uppercase">
        <h2 id="numeros-finais" className="font-sans tracking-[0.2em]">
          Números finais
        </h2>
        <span className="flex items-center gap-1.5 text-partida-suave dark:text-primary-foreground">
          <CircleCheck className="size-3.5" aria-hidden />
          Viagem concluída
        </span>
      </div>

      <div
        className="grid grid-cols-[auto_1fr_auto] items-center gap-3 px-5 pt-5 pb-3"
        aria-hidden
      >
        <p className="font-mono text-3xl font-bold tracking-tight">GRU</p>
        <div className="relative flex items-center">
          <span className="w-full border-t-2 border-dashed border-primary/40" />
          <Plane
            className="absolute left-1/2 size-6 -translate-x-1/2 rotate-45 fill-primary text-primary motion-safe:animate-flutuar"
            strokeWidth={1.5}
          />
        </div>
        <p className="font-mono text-3xl font-bold tracking-tight">MAR</p>
      </div>

      <Perfuracao furo="bg-background" />

      <ul className="grid grid-cols-3 gap-2 px-5 pt-2 pb-5">
        {NUMEROS.map(({ valor, rotulo }) => (
          <li key={rotulo} className="grid content-start gap-1">
            <strong className="font-mono text-4xl leading-none font-bold tracking-tight text-primary tabular-nums">
              {valor.toLocaleString("pt-BR")}
            </strong>{" "}
            <span className="text-xs leading-snug text-pretty text-muted-foreground">
              {rotulo}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}
