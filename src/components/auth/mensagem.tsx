import { CircleAlert, CircleCheck } from "lucide-react";

export function Mensagem({
  erro,
  sucesso,
}: {
  erro?: string;
  sucesso?: string;
}) {
  if (erro) {
    return (
      <div
        role="alert"
        aria-live="polite"
        className="flex gap-2.5 rounded-xl border border-destructive/25 bg-destructive/8 px-3.5 py-3 text-sm text-destructive"
      >
        <CircleAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
        <p>{erro}</p>
      </div>
    );
  }
  if (sucesso) {
    return (
      <output
        aria-live="polite"
        className="flex gap-2.5 rounded-xl border border-whatsapp/25 bg-whatsapp/8 px-3.5 py-3 text-sm text-foreground"
      >
        <CircleCheck
          className="mt-0.5 size-4 shrink-0 text-whatsapp"
          aria-hidden
        />
        <p>{sucesso}</p>
      </output>
    );
  }
  return null;
}
