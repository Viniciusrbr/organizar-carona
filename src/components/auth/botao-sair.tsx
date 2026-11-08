import { Button } from "@/components/ui/button";
import { sair } from "@/lib/auth/actions";

export function BotaoSair() {
  return (
    <form action={sair}>
      <Button type="submit" variant="outline">
        Sair
      </Button>
    </form>
  );
}
