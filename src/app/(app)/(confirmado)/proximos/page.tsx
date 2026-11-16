import { cn } from "cn";
import {
  Clock,
  Eye,
  EyeOff,
  type LucideIcon,
  MapPin,
  Pencil,
  PlaneLanding,
  PlaneTakeoff,
  SearchX,
  Users,
} from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { AtualizacaoAutomatica } from "@/components/atualizacao-automatica";
import { ICONES_MEIO, ParticipanteCard } from "@/components/participante-card";
import { Perfuracao } from "@/components/perfuracao";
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
import { origemDestino } from "@/lib/contatos/clique";
import type { CodigoLocal } from "@/lib/planilha/normalizar";
import { relatarErro } from "@/lib/relatar-erro";
import { createClient } from "@/lib/supabase/server";
import type { Secao } from "@/lib/viagem/campos";
import { obterMinhaViagem } from "@/lib/viagem/dados";
import {
  caronaResolvida,
  STATUS_PADRAO,
  type StatusCarona,
} from "@/lib/viagem/status";

const JANELAS = [1, 2, 3] as const;
type Janela = (typeof JANELAS)[number];

function lerParametros(sp: Record<string, string | string[] | undefined>) {
  const aba: Secao = sp.aba === "partida" ? "partida" : "chegada";
  const janelaNum = Number(sp.janela);
  const janela: Janela = JANELAS.includes(janelaNum as Janela)
    ? (janelaNum as Janela)
    : 2;
  // por padrão, quem já combinou ou vai por conta própria fica escondido
  const todos = sp.todos === "1";
  return { aba, janela, todos };
}

function href(aba: Secao, janela: Janela, todos: boolean) {
  const params = new URLSearchParams();
  if (aba !== "chegada") params.set("aba", aba);
  if (janela !== 2) params.set("janela", String(janela));
  if (todos) params.set("todos", "1");
  const qs = params.toString();
  return qs ? `/proximos?${qs}` : "/proximos";
}

export default async function ProximosPage({
  searchParams,
}: PageProps<"/proximos">) {
  const { aba, janela, todos } = lerParametros(await searchParams);
  const supabase = await createClient();

  const [viagem, { data: proximos, error }] = await Promise.all([
    obterMinhaViagem(),
    supabase.rpc("participantes_proximos", { janela_horas: janela }),
  ]);
  if (error) relatarErro("Erro em participantes_proximos", error);

  const visivel = (p: { status: StatusCarona }) =>
    todos || !caronaResolvida(p.status);
  const doTrecho = (proximos ?? []).filter((p) => p.tipo === aba);
  const lista = doTrecho.filter(visivel);
  const resolvidos = doTrecho.filter((p) => caronaResolvida(p.status)).length;
  const contagem = (s: Secao) =>
    (proximos ?? []).filter((p) => p.tipo === s && visivel(p)).length;

  const minha = {
    codigo: viagem?.[`${aba}_codigo`] ?? null,
    local: viagem?.[`${aba}_local`] ?? null,
    em: viagem?.[`${aba}_em`] ?? null,
  };

  return (
    <main className="mx-auto flex w-full max-w-xl flex-1 flex-col gap-6 px-4 py-6">
      <AtualizacaoAutomatica />
      <header className="grid gap-1">
        <h1 className="text-3xl font-extrabold">Próximos de mim</h1>
        <p className="text-muted-foreground">
          Quem chega e parte pelo mesmo lugar que você, perto do seu horário.
        </p>
      </header>

      <ResumoViagem viagem={viagem} />

      <div className="grid gap-3">
        <nav
          aria-label="Chegada ou partida"
          className="grid grid-cols-2 gap-1 rounded-2xl border bg-muted/70 p-1"
        >
          {(["chegada", "partida"] as const).map((s) => (
            <Link
              key={s}
              href={href(s, janela, todos)}
              aria-current={aba === s ? "page" : undefined}
              className="flex h-11 items-center justify-center gap-2 rounded-xl text-sm font-semibold text-muted-foreground transition-colors duration-150 hover:text-foreground aria-[current=page]:bg-card aria-[current=page]:text-foreground aria-[current=page]:shadow-sm"
            >
              {s === "chegada" ? (
                <PlaneLanding className="size-4 text-chegada" aria-hidden />
              ) : (
                <PlaneTakeoff className="size-4 text-partida" aria-hidden />
              )}
              {s === "chegada" ? "Chegada" : "Partida"}
              {contagem(s) > 0 && (
                <span className="min-w-5 rounded-full bg-primary px-1.5 py-px text-center text-xs text-primary-foreground tabular-nums">
                  {contagem(s)}
                </span>
              )}
            </Link>
          ))}
        </nav>

        <div className="flex flex-wrap items-center gap-x-3 gap-y-2 text-sm">
          <span className="flex items-center gap-1.5 text-muted-foreground">
            <Clock className="size-4" aria-hidden />
            Horário parecido
          </span>
          <nav aria-label="Janela de horário" className="flex gap-1.5">
            {JANELAS.map((j) => (
              <Link
                key={j}
                href={href(aba, j, todos)}
                aria-current={janela === j ? "page" : undefined}
                className="flex h-9 min-w-14 items-center justify-center rounded-full border bg-card px-3 font-mono font-semibold transition-colors duration-150 hover:border-primary/50 aria-[current=page]:border-foreground aria-[current=page]:bg-foreground aria-[current=page]:text-background"
              >
                ±{j}h
              </Link>
            ))}
          </nav>
        </div>

        {resolvidos > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-sm text-muted-foreground">
            <p>
              {todos
                ? "Mostrando também quem já resolveu a carona."
                : resolvidos === 1
                  ? "1 pessoa já resolveu a carona e está escondida."
                  : `${resolvidos} pessoas já resolveram a carona e estão escondidas.`}
            </p>
            <Link
              href={href(aba, janela, !todos)}
              className="-mx-2 flex h-11 items-center gap-1.5 rounded-xl px-2 font-semibold text-primary transition-colors duration-150 hover:bg-primary/10"
            >
              {todos ? (
                <EyeOff className="size-4" aria-hidden />
              ) : (
                <Eye className="size-4" aria-hidden />
              )}
              {todos ? "Esconder quem já resolveu" : "Mostrar todos"}
            </Link>
          </div>
        )}
      </div>

      {!minha.codigo || !minha.em ? (
        <Convite aba={aba} />
      ) : minha.codigo === "OUTRO" ? (
        <Aviso icone={MapPin}>
          Seu local de {aba} não é um dos pontos conhecidos (Guarulhos,
          Congonhas, Viracopos, Tietê ou Mariápolis), então não dá para buscar
          quem está perto do seu horário.{" "}
          <Link href="/participantes" className="font-medium underline">
            Veja a lista de participantes
          </Link>
          .
        </Aviso>
      ) : error ? (
        <Aviso icone={SearchX}>
          Não foi possível carregar a lista agora. Tente de novo em instantes.
        </Aviso>
      ) : lista.length === 0 && resolvidos > 0 ? (
        <Aviso icone={Users}>
          {resolvidos === 1
            ? "A pessoa perto do seu horário já combinou a carona ou vai por conta própria."
            : `Todas as ${resolvidos} pessoas perto do seu horário já combinaram a carona ou vão por conta própria.`}{" "}
          <Link
            href={href(aba, janela, true)}
            className="font-medium underline"
          >
            Mostrar todos
          </Link>
        </Aviso>
      ) : lista.length === 0 ? (
        <Aviso icone={Users}>
          Ninguém {aba === "chegada" ? "chegando" : "partindo"}{" "}
          {localComPreposicao(minha, aba === "chegada" ? "em" : "de")} perto do
          seu horário ainda. Volte mais tarde, a lista atualiza sozinha.
          {janela < 3 && (
            <>
              {" "}
              <Link
                href={href(aba, 3, todos)}
                className="font-medium underline"
              >
                Ampliar para ±3h
              </Link>
            </>
          )}
        </Aviso>
      ) : (
        <ul className="grid gap-4">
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
                  registroId={p.origem === "planilha" ? p.registro_id : null}
                  clique={{ origem: origemDestino(p.origem), aba: "proximos" }}
                  precisaRevisao={Boolean(p.precisa_revisao)}
                  destaque={textoDiferenca(aba, p.diferenca_minutos)}
                  itens={[
                    {
                      icone: MapPin,
                      texto: localCurto(p) ?? "Local não informado",
                      tom: aba,
                    },
                    { icone: Clock, texto: `${dia} às ${hora}` },
                    ...(meio && p.meio
                      ? [{ icone: ICONES_MEIO[p.meio], texto: meio }]
                      : []),
                  ]}
                  observacoes={p.observacoes}
                  carona={{
                    // padrão se o banco ainda não devolver os campos
                    selos: [{ status: p.status ?? STATUS_PADRAO }],
                    pessoas: p.pessoas_no_grupo ?? 1,
                  }}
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

/** Sigla grande do cartão; OUTRO usa o texto livre. */
const SIGLAS: Record<Exclude<CodigoLocal, "OUTRO">, string> = {
  GRU: "GRU",
  CGH: "CGH",
  VCP: "VCP",
  TIETE: "Tietê",
  MARIAPOLIS: "Mariápolis",
};

const AEROPORTOS: readonly CodigoLocal[] = ["GRU", "CGH", "VCP"];

/** "Minha viagem" no formato de cartão de embarque. */
function ResumoViagem({ viagem }: { viagem: Viagem }) {
  const trecho = (s: Secao) => {
    const codigo = viagem?.[`${s}_codigo`] ?? null;
    const em = viagem?.[`${s}_em`] ?? null;
    if (!codigo || !em) return null;
    const local = localCurto({ codigo, local: viagem?.[`${s}_local`] ?? null });
    const { dia, hora } = diaHora(em);
    return {
      sigla: codigo === "OUTRO" ? (local ?? "Outro lugar") : SIGLAS[codigo],
      aeroporto: AEROPORTOS.includes(codigo),
      local,
      dia,
      hora,
    };
  };

  return (
    <section
      aria-labelledby="minha-viagem-titulo"
      className="relative overflow-hidden rounded-3xl bg-foreground text-background shadow-xl shadow-foreground/15 motion-safe:animate-in motion-safe:fade-in motion-safe:duration-500"
    >
      <div className="flex items-center justify-between gap-2 px-5 pt-3">
        <h2
          id="minha-viagem-titulo"
          className="font-sans text-xs font-semibold tracking-[0.2em] text-background/70 uppercase"
        >
          Minha viagem
        </h2>
        <Link
          href="/minha-viagem"
          className="-mr-2 flex h-11 items-center gap-1.5 rounded-xl px-3 text-sm font-semibold text-partida-suave transition-colors duration-150 hover:bg-background/10 dark:text-primary-foreground"
        >
          <Pencil className="size-3.5" aria-hidden />
          Editar
        </Link>
      </div>
      <dl className="grid grid-cols-2 gap-4 px-5 pb-3">
        {(["chegada", "partida"] as const).map((s) => {
          const t = trecho(s);
          const Icone = s === "chegada" ? PlaneLanding : PlaneTakeoff;
          return (
            <div
              key={s}
              className={cn(
                "grid min-w-0 content-start gap-1",
                s === "partida" && "text-right",
              )}
            >
              <dt
                className={cn(
                  "flex items-center gap-1.5 text-xs font-medium tracking-wide text-background/70 uppercase",
                  s === "partida" && "justify-end",
                )}
              >
                <Icone className="size-3.5" aria-hidden />
                {s === "chegada" ? "Chegada" : "Partida"}
              </dt>
              {t ? (
                <dd className="grid min-w-0 gap-0.5">
                  <span
                    className={cn(
                      "truncate font-bold tracking-tight",
                      t.aeroporto
                        ? "font-mono text-4xl"
                        : "py-1 font-heading text-2xl",
                    )}
                    title={t.local ?? undefined}
                  >
                    {t.sigla}
                  </span>
                  <span className="font-mono text-sm text-background/80">
                    {t.dia} · {t.hora}
                  </span>
                </dd>
              ) : (
                <dd className="pt-2 text-sm text-background/70">
                  Não informada
                </dd>
              )}
            </div>
          );
        })}
      </dl>
      <Perfuracao className="[&>span:nth-child(2)]:border-background/25" />
      <p className="px-5 pt-1 pb-4 text-xs text-background/70">
        Congresso Gen 2 · Mariápolis Ginetta · horário de Brasília
      </p>
    </section>
  );
}

function Convite({ aba }: { aba: Secao }) {
  const Icone = aba === "chegada" ? PlaneLanding : PlaneTakeoff;
  return (
    <div className="grid justify-items-center gap-3 rounded-3xl border-2 border-dashed bg-card/60 px-5 py-8 text-center">
      <span
        className={cn(
          "flex size-14 items-center justify-center rounded-2xl",
          aba === "chegada"
            ? "bg-chegada-suave text-chegada"
            : "bg-partida-suave text-partida",
        )}
        aria-hidden
      >
        <Icone className="size-7" />
      </span>
      <p className="font-heading text-lg font-bold text-balance">
        Você ainda não informou sua {aba === "chegada" ? "chegada" : "partida"}.
      </p>
      <p className="max-w-xs text-sm text-muted-foreground">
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
          "mt-1 h-12 px-5 text-base",
        )}
      >
        Informar {aba === "chegada" ? "chegada" : "partida"}
      </Link>
    </div>
  );
}

function Aviso({
  icone: Icone,
  children,
}: {
  icone: LucideIcon;
  children: ReactNode;
}) {
  return (
    <div className="grid justify-items-center gap-3 rounded-3xl border bg-card/60 px-5 py-8 text-center">
      <span
        className="flex size-12 items-center justify-center rounded-2xl bg-muted text-muted-foreground"
        aria-hidden
      >
        <Icone className="size-6" />
      </span>
      <p className="max-w-sm text-sm text-pretty text-muted-foreground [&_a]:text-primary">
        {children}
      </p>
    </div>
  );
}
