import { cn } from "cn";
import { Clock, MapPin, PlaneLanding, PlaneTakeoff } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { AtualizacaoAutomatica } from "@/components/atualizacao-automatica";
import { ICONES_MEIO, ParticipanteCard } from "@/components/participante-card";
import { buttonVariants } from "@/components/ui/button";
import {
  dadosDaPlanilha,
  diaHora,
  linkWhatsApp,
  localComPreposicao,
  localCurto,
  mensagemContato,
  NOMES_MEIO_CURTO,
  textoDiferenca,
} from "@/lib/contato";
import { createClient } from "@/lib/supabase/server";
import type { Secao } from "@/lib/viagem/campos";
import { obterMinhaViagem } from "@/lib/viagem/dados";

const JANELAS = [1, 2, 3] as const;
type Janela = (typeof JANELAS)[number];

function lerParametros(sp: Record<string, string | string[] | undefined>) {
  const aba: Secao = sp.aba === "partida" ? "partida" : "chegada";
  const janelaNum = Number(sp.janela);
  const janela: Janela = JANELAS.includes(janelaNum as Janela)
    ? (janelaNum as Janela)
    : 2;
  return { aba, janela };
}

function href(aba: Secao, janela: Janela) {
  const params = new URLSearchParams();
  if (aba !== "chegada") params.set("aba", aba);
  if (janela !== 2) params.set("janela", String(janela));
  const qs = params.toString();
  return qs ? `/proximos?${qs}` : "/proximos";
}

export default async function ProximosPage({
  searchParams,
}: PageProps<"/proximos">) {
  const { aba, janela } = lerParametros(await searchParams);
  const supabase = await createClient();

  const [viagem, { data: proximos, error }] = await Promise.all([
    obterMinhaViagem(),
    supabase.rpc("participantes_proximos", { janela_horas: janela }),
  ]);
  if (error) console.error("Erro em participantes_proximos", error);

  const lista = (proximos ?? []).filter((p) => p.tipo === aba);
  const contagem = (s: Secao) =>
    (proximos ?? []).filter((p) => p.tipo === s).length;

  const minha = {
    codigo: viagem?.[`${aba}_codigo`] ?? null,
    local: viagem?.[`${aba}_local`] ?? null,
    em: viagem?.[`${aba}_em`] ?? null,
  };

  return (
    <main className="mx-auto flex w-full max-w-xl flex-1 flex-col gap-5 px-4 py-6">
      <AtualizacaoAutomatica />
      <h1 className="text-2xl font-semibold">Próximos de mim</h1>

      <ResumoViagem viagem={viagem} />

      <div className="grid gap-3">
        <nav
          aria-label="Chegada ou partida"
          className="grid grid-cols-2 rounded-xl bg-muted p-1"
        >
          {(["chegada", "partida"] as const).map((s) => (
            <Link
              key={s}
              href={href(s, janela)}
              aria-current={aba === s ? "page" : undefined}
              className="flex h-10 items-center justify-center gap-1.5 rounded-lg text-sm font-medium text-muted-foreground aria-[current=page]:bg-background aria-[current=page]:text-foreground aria-[current=page]:shadow-sm"
            >
              {s === "chegada" ? "Chegada" : "Partida"}
              {contagem(s) > 0 && (
                <span className="rounded-full bg-primary px-1.5 text-xs text-primary-foreground">
                  {contagem(s)}
                </span>
              )}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-2 text-sm">
          <span className="text-muted-foreground">Horário parecido:</span>
          <nav aria-label="Janela de horário" className="flex gap-1">
            {JANELAS.map((j) => (
              <Link
                key={j}
                href={href(aba, j)}
                aria-current={janela === j ? "page" : undefined}
                className="rounded-full border px-3 py-1.5 font-medium aria-[current=page]:border-primary aria-[current=page]:bg-primary aria-[current=page]:text-primary-foreground"
              >
                ±{j}h
              </Link>
            ))}
          </nav>
        </div>
      </div>

      {!minha.codigo || !minha.em ? (
        <Convite aba={aba} />
      ) : minha.codigo === "OUTRO" ? (
        <Aviso>
          Seu local de {aba} não é um dos pontos conhecidos (Guarulhos,
          Congonhas, Viracopos, Tietê ou Mariápolis), então não dá para buscar
          quem está perto do seu horário.{" "}
          <Link href="/participantes" className="font-medium underline">
            Veja a lista de participantes
          </Link>
          .
        </Aviso>
      ) : error ? (
        <Aviso>
          Não foi possível carregar a lista agora. Tente de novo em instantes.
        </Aviso>
      ) : lista.length === 0 ? (
        <Aviso>
          Ninguém {aba === "chegada" ? "chegando" : "partindo"}{" "}
          {localComPreposicao(minha, aba === "chegada" ? "em" : "de")} perto do
          seu horário ainda. Volte mais tarde, a lista atualiza sozinha.
          {janela < 3 && (
            <>
              {" "}
              <Link
                href={href(aba, 3)}
                className="font-medium text-foreground underline"
              >
                Ampliar para ±3h
              </Link>
            </>
          )}
        </Aviso>
      ) : (
        <ul className="grid gap-3">
          {lista.map((p) => {
            const { dia, hora } = diaHora(p.data_hora);
            const meio = p.meio
              ? [NOMES_MEIO_CURTO[p.meio], p.voo].filter(Boolean).join(" · ")
              : null;
            return (
              <li key={`${p.origem}-${p.user_id ?? p.registro_id}`}>
                <ParticipanteCard
                  nome={p.nome}
                  planilha={dadosDaPlanilha(p.confirmado_em)}
                  precisaRevisao={Boolean(p.precisa_revisao)}
                  destaque={textoDiferenca(aba, p.diferenca_minutos)}
                  itens={[
                    {
                      icone: MapPin,
                      texto: localCurto(p) ?? "Local não informado",
                    },
                    { icone: Clock, texto: `${dia} às ${hora}` },
                    ...(meio && p.meio
                      ? [{ icone: ICONES_MEIO[p.meio], texto: meio }]
                      : []),
                  ]}
                  observacoes={p.observacoes}
                  contato={linkWhatsApp(
                    p.telefone,
                    mensagemContato({
                      nome: p.nome,
                      secao: aba,
                      codigo: p.codigo,
                      local: p.local,
                      em: p.data_hora,
                    }),
                  )}
                />
              </li>
            );
          })}
        </ul>
      )}
    </main>
  );
}

type Viagem = Awaited<ReturnType<typeof obterMinhaViagem>>;

function ResumoViagem({ viagem }: { viagem: Viagem }) {
  const linha = (s: Secao) => {
    const codigo = viagem?.[`${s}_codigo`] ?? null;
    const em = viagem?.[`${s}_em`] ?? null;
    if (!codigo || !em) return "Não informada";
    const local = localCurto({ codigo, local: viagem?.[`${s}_local`] ?? null });
    const { dia, hora } = diaHora(em);
    return `${local} · ${dia} às ${hora}`;
  };

  return (
    <section
      aria-label="Minha viagem"
      className="grid gap-2 rounded-xl border p-4 text-sm"
    >
      <div className="flex items-center justify-between gap-2">
        <h2 className="font-semibold">Minha viagem</h2>
        <Link
          href="/minha-viagem"
          className="font-medium text-primary underline-offset-4 hover:underline"
        >
          Editar
        </Link>
      </div>
      <p className="flex items-start gap-2">
        <PlaneLanding
          className="mt-0.5 size-4 shrink-0 text-muted-foreground"
          aria-hidden
        />
        <span>
          <span className="font-medium">Chegada:</span> {linha("chegada")}
        </span>
      </p>
      <p className="flex items-start gap-2">
        <PlaneTakeoff
          className="mt-0.5 size-4 shrink-0 text-muted-foreground"
          aria-hidden
        />
        <span>
          <span className="font-medium">Partida:</span> {linha("partida")}
        </span>
      </p>
    </section>
  );
}

function Convite({ aba }: { aba: Secao }) {
  return (
    <div className="grid gap-3 rounded-xl border border-dashed p-5 text-center">
      <p className="font-medium">
        Você ainda não informou sua {aba === "chegada" ? "chegada" : "partida"}.
      </p>
      <p className="text-sm text-muted-foreground">
        Conte quando e{" "}
        {aba === "chegada"
          ? "onde você chega"
          : "de onde você parte para ir embora"}{" "}
        para ver quem está no mesmo horário.
      </p>
      <Link
        href="/minha-viagem"
        className={cn(
          buttonVariants({ size: "lg" }),
          "h-11 justify-self-center",
        )}
      >
        Informar {aba === "chegada" ? "chegada" : "partida"}
      </Link>
    </div>
  );
}

function Aviso({ children }: { children: ReactNode }) {
  return (
    <p className="rounded-xl bg-muted p-5 text-center text-sm text-muted-foreground">
      {children}
    </p>
  );
}
