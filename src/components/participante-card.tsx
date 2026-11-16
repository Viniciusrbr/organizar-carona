import { cn } from "cn";
import {
  Bus,
  Car,
  CircleCheck,
  Clock,
  FileSpreadsheet,
  type LucideIcon,
  MessageCircle,
  Navigation,
  Plane,
  Route,
  Search,
  TriangleAlert,
  UserPlus,
  Users,
} from "lucide-react";
import { BotaoContato } from "@/components/botao-contato";
import { BotaoEsteSouEu } from "@/components/botao-este-sou-eu";
import { Perfuracao } from "@/components/perfuracao";
import { buttonVariants } from "@/components/ui/button";
import type { CliqueContato } from "@/lib/contatos/clique";
import type { MeioTransporte } from "@/lib/planilha/normalizar";
import {
  SELOS_STATUS,
  type SeloStatus,
  type StatusCarona,
  textoPessoas,
} from "@/lib/viagem/status";

export const ICONES_MEIO: Record<MeioTransporte, LucideIcon> = {
  aviao: Plane,
  onibus: Bus,
  carro: Car,
  outro: Route,
};

export type ItemCard = {
  icone: LucideIcon;
  /** Rótulo opcional antes do texto (ex.: "Chegada"). */
  rotulo?: string;
  texto: string;
  /** Cor do ícone: chegada (céu), partida (coral) ou neutra. */
  tom?: "chegada" | "partida";
};

type Props = {
  nome: string | null;
  planilha: boolean;
  precisaRevisao: boolean;
  /** Linha em destaque, ex.: "chega 40 min depois de você". */
  destaque?: string;
  itens: ItemCard[];
  observacoes: string | null;
  /** Link do wa.me (null se não houver telefone válido). */
  contato: string | null;
  /** Origem do destino e aba, para contatos_cliques (sem telefone). */
  clique: CliqueContato;
  /** Registro da planilha (origem planilha): mostra o botão "Este sou eu". */
  registroId?: number | null;
  /** Status da carona (por trecho) e tamanho do grupo. */
  carona: { selos: SeloStatus[]; pessoas: number | null };
};

const ESTILOS_STATUS: Record<
  StatusCarona,
  { icone: LucideIcon; classe: string }
> = {
  procurando: { icone: Search, classe: "bg-chegada-suave text-chegada" },
  tenho_vagas: { icone: UserPlus, classe: "bg-whatsapp/12 text-whatsapp" },
  combinado: { icone: CircleCheck, classe: "bg-muted text-muted-foreground" },
  por_conta_propria: {
    icone: Navigation,
    classe: "bg-muted text-muted-foreground",
  },
};

const TONS_ICONE = {
  chegada: "bg-chegada-suave text-chegada",
  partida: "bg-partida-suave text-partida",
  neutro: "bg-muted text-muted-foreground",
} as const;

/** Tons do avatar, escolhidos de forma estável pelo nome. */
const TONS_AVATAR = [
  "bg-chegada-suave text-chegada",
  "bg-partida-suave text-partida",
  "bg-whatsapp/12 text-whatsapp",
  "bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-200",
  "bg-violet-100 text-violet-800 dark:bg-violet-950/60 dark:text-violet-200",
] as const;

function iniciais(nome: string): string {
  const partes = nome.trim().split(/\s+/).filter(Boolean);
  if (partes.length === 0) return "?";
  const primeira = partes[0].charAt(0);
  const ultima = partes.length > 1 ? partes[partes.length - 1].charAt(0) : "";
  return (primeira + ultima).toLocaleUpperCase("pt-BR");
}

function tomAvatar(nome: string): string {
  let soma = 0;
  for (const c of nome) soma = (soma + c.charCodeAt(0)) % 997;
  return TONS_AVATAR[soma % TONS_AVATAR.length];
}

export function ParticipanteCard({
  nome,
  planilha,
  precisaRevisao,
  destaque,
  itens,
  observacoes,
  contato,
  clique,
  registroId,
  carona,
}: Props) {
  const nomeExibido = nome?.trim() || "Sem nome";

  return (
    <article className="relative overflow-hidden rounded-2xl border bg-card text-card-foreground shadow-sm shadow-foreground/3 transition-shadow duration-200 hover:shadow-md motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-1 motion-safe:duration-300">
      <div className="grid gap-3.5 p-4 pb-2">
        <header className="flex items-start gap-3">
          <span
            className={cn(
              "flex size-11 shrink-0 items-center justify-center rounded-full font-heading text-base font-bold",
              tomAvatar(nomeExibido),
            )}
            aria-hidden
          >
            {iniciais(nomeExibido)}
          </span>
          <div className="grid min-w-0 flex-1 gap-1.5 pt-0.5">
            <h3 className="text-[1.0625rem] leading-snug font-bold wrap-break-word">
              {nomeExibido}
            </h3>
            <div className="flex flex-wrap gap-1.5">
              {carona.selos.map(({ trecho, status }) => {
                const { icone, classe } = ESTILOS_STATUS[status];
                return (
                  <Selo key={trecho ?? status} icone={icone} classe={classe}>
                    {trecho
                      ? `${trecho}: ${SELOS_STATUS[status]}`
                      : SELOS_STATUS[status]}
                  </Selo>
                );
              })}
              <Selo icone={Users}>{textoPessoas(carona.pessoas)}</Selo>
            </div>
            {(planilha || precisaRevisao) && (
              <div className="flex flex-wrap gap-1.5">
                {planilha && (
                  <Selo icone={FileSpreadsheet}>
                    Dados da planilha — podem estar desatualizados
                  </Selo>
                )}
                {precisaRevisao && (
                  <Selo icone={TriangleAlert} alerta>
                    Horário a confirmar
                  </Selo>
                )}
              </div>
            )}
          </div>
        </header>

        {destaque && (
          <p className="flex items-center gap-1.5 justify-self-start rounded-full bg-primary/10 px-3 py-1 text-sm font-semibold text-primary">
            <Clock className="size-3.5" aria-hidden />
            {destaque}
          </p>
        )}

        {itens.length > 0 && (
          <ul className="grid gap-2 text-sm">
            {itens.map(({ icone: Icone, rotulo, texto, tom }) => (
              <li
                key={`${rotulo}-${texto}`}
                className="flex items-start gap-2.5"
              >
                <span
                  className={cn(
                    "flex size-7 shrink-0 items-center justify-center rounded-lg",
                    TONS_ICONE[tom ?? "neutro"],
                  )}
                  aria-hidden
                >
                  <Icone className="size-4" />
                </span>
                <span className="min-w-0 pt-1 wrap-break-word">
                  {rotulo && (
                    <span className="mr-1 text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                      {rotulo}
                    </span>
                  )}
                  <span className="font-medium">{texto}</span>
                </span>
              </li>
            ))}
          </ul>
        )}

        {observacoes && (
          <blockquote className="rounded-r-lg border-l-3 border-primary/40 bg-muted/70 px-3 py-2 text-sm wrap-break-word whitespace-pre-line text-foreground/90">
            {observacoes}
          </blockquote>
        )}
      </div>

      <Perfuracao />

      <div className="px-4 pt-1 pb-4">
        {contato ? (
          <BotaoContato
            href={contato}
            clique={clique}
            className={cn(
              buttonVariants({ size: "lg" }),
              "h-12 w-full bg-whatsapp text-base text-whatsapp-foreground shadow-whatsapp/25 hover:bg-whatsapp/90",
            )}
          >
            <MessageCircle className="size-5" aria-hidden />
            Entrar em contato
          </BotaoContato>
        ) : (
          <p className="py-2 text-center text-sm text-muted-foreground">
            Sem WhatsApp válido para contato.
          </p>
        )}
        {registroId != null && (
          <div className="mt-2">
            <BotaoEsteSouEu registroId={registroId} />
          </div>
        )}
      </div>
    </article>
  );
}

function Selo({
  alerta = false,
  classe,
  icone: Icone,
  children,
}: {
  alerta?: boolean;
  /** Cores próprias (ex.: status da carona). */
  classe?: string;
  icone: LucideIcon;
  children: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-xs font-medium",
        classe ??
          (alerta
            ? "bg-amber-100 text-amber-900 dark:bg-amber-950/50 dark:text-amber-200"
            : "bg-secondary text-secondary-foreground"),
      )}
    >
      <Icone className="size-3" aria-hidden />
      {children}
    </span>
  );
}
