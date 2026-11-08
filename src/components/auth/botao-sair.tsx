import { LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import { sair } from "@/lib/auth/actions";

export function BotaoSair() {
  return (
    <form action={sair}>
      <Button
        type="submit"
        variant="ghost"
        className="h-11 px-3 text-muted-foreground"
      >
        <LogOut aria-hidden />
        Sair
      </Button>
    </form>
  );
}
