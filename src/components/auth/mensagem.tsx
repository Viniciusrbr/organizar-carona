import { Alert, AlertDescription } from "@/components/ui/alert";

export function Mensagem({
  erro,
  sucesso,
}: {
  erro?: string;
  sucesso?: string;
}) {
  if (erro) {
    return (
      <Alert variant="destructive" aria-live="polite">
        <AlertDescription>{erro}</AlertDescription>
      </Alert>
    );
  }
  if (sucesso) {
    return (
      <Alert aria-live="polite">
        <AlertDescription>{sucesso}</AlertDescription>
      </Alert>
    );
  }
  return null;
}
