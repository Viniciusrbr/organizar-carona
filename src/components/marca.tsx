import { cn } from "cn";
import { CarFront } from "lucide-react";

/** Logotipo do app: selo terracota com um carro + "Caronas Gen 2". */
export function Marca({
  className,
  compacta = false,
}: {
  className?: string;
  /** Só o selo no celular, texto a partir de sm. */
  compacta?: boolean;
}) {
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <span
        className="flex size-9 shrink-0 -rotate-6 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-md shadow-primary/25"
        aria-hidden
      >
        <CarFront className="size-5" strokeWidth={2.2} />
      </span>
      <span
        className={cn(
          "font-heading text-lg leading-none font-bold tracking-tight",
          compacta && "sr-only sm:not-sr-only",
        )}
      >
        Caronas <span className="text-primary">Gen 2</span>
      </span>
    </span>
  );
}
