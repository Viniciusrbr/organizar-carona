import { cn } from "cn";
import {
  Bus,
  Car,
  type LucideIcon,
  MessageCircle,
  Plane,
  Route,
} from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import type { MeioTransporte } from "@/lib/planilha/normalizar";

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
};

export function ParticipanteCard({
  nome,
  planilha,
  precisaRevisao,
  destaque,
  itens,
  observacoes,
  contato,
}: Props) {
  return (
    <article className="grid gap-3 rounded-xl border bg-card p-4 text-card-foreground">
      <header className="grid gap-1.5">
        <h3 className="text-base leading-snug font-semibold break-words">
          {nome?.trim() || "Sem nome"}
        </h3>
        {(planilha || precisaRevisao) && (
          <div className="flex flex-wrap gap-1.5">
            {planilha && (
              <Selo>Dados da planilha — podem estar desatualizados</Selo>
            )}
            {precisaRevisao && <Selo alerta>Horário a confirmar</Selo>}
          </div>
        )}
        {destaque && (
          <p className="text-sm font-medium text-primary">{destaque}</p>
        )}
      </header>

      {itens.length > 0 && (
        <ul className="grid gap-1.5 text-sm">
          {itens.map(({ icone: Icone, rotulo, texto }) => (
            <li key={`${rotulo}-${texto}`} className="flex items-start gap-2">
              <Icone
                className="mt-0.5 size-4 shrink-0 text-muted-foreground"
                aria-hidden
              />
              <span className="min-w-0 break-words">
                {rotulo && <span className="font-medium">{rotulo}: </span>}
                {texto}
              </span>
            </li>
          ))}
        </ul>
      )}

      {observacoes && (
        <blockquote className="rounded-lg bg-muted px-3 py-2 text-sm break-words whitespace-pre-line">
          {observacoes}
        </blockquote>
      )}

      {contato ? (
        <a
          href={contato}
          target="_blank"
          rel="noopener noreferrer"
          className={cn(
            buttonVariants({ size: "lg" }),
            "h-11 w-full text-base",
          )}
        >
          <MessageCircle aria-hidden />
          Entrar em contato
        </a>
      ) : (
        <p className="text-center text-sm text-muted-foreground">
          Sem WhatsApp válido para contato.
        </p>
      )}
    </article>
  );
}

function Selo({
  alerta = false,
  children,
}: {
  alerta?: boolean;
  children: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex rounded-md px-2 py-0.5 text-xs font-medium",
        alerta
          ? "bg-amber-100 text-amber-900 dark:bg-amber-950/50 dark:text-amber-200"
          : "bg-secondary text-secondary-foreground",
      )}
    >
      {children}
    </span>
  );
}
