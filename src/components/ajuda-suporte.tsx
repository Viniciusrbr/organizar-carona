import { cn } from "cn";
import { MessageCircle } from "lucide-react";
import { linkWhatsApp } from "@/lib/contato";

/** WhatsApp de quem mantém o app, para problemas e dúvidas de uso. */
const TELEFONE_SUPORTE = "+5591987440917";
const TELEFONE_SUPORTE_EXIBICAO = "(91) 98744-0917";

const LINK_SUPORTE = linkWhatsApp(
  TELEFONE_SUPORTE,
  "Oi! Estou usando o app de caronas do Congresso Gen 2 e encontrei um problema:",
);

/** Aviso "Teve algum problema? Fale comigo no WhatsApp". */
export function AjudaSuporte({ className }: { className?: string }) {
  if (!LINK_SUPORTE) return null;
  return (
    <p
      className={cn(
        "flex items-start justify-center gap-2 text-center text-sm text-pretty text-muted-foreground",
        className,
      )}
    >
      <MessageCircle
        className="mt-0.5 size-4 shrink-0 text-whatsapp"
        aria-hidden
      />
      <span>
        Encontrou algum problema ou dificuldade? Fale direto comigo no WhatsApp:{" "}
        <a
          href={LINK_SUPORTE}
          target="_blank"
          rel="noopener noreferrer"
          className="font-semibold whitespace-nowrap text-foreground underline underline-offset-4 outline-none hover:text-primary focus-visible:rounded-sm focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          {TELEFONE_SUPORTE_EXIBICAO}
        </a>
      </span>
    </p>
  );
}
