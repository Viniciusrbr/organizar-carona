import { cn } from "cn";

/**
 * Picote de cartão de embarque: linha tracejada com dois "furos" nas bordas.
 * O card pai precisa de `relative overflow-hidden` e a cor de `furo` deve ser
 * a do fundo atrás do card.
 */
export function Perfuracao({
  className,
  furo = "bg-background",
}: {
  className?: string;
  furo?: string;
}) {
  return (
    <div className={cn("relative h-5", className)} aria-hidden>
      <span
        className={cn(
          "absolute top-1/2 -left-2.5 size-5 -translate-y-1/2 rounded-full border",
          furo,
        )}
      />
      <span className="absolute inset-x-4 top-1/2 border-t-2 border-dashed border-border" />
      <span
        className={cn(
          "absolute top-1/2 -right-2.5 size-5 -translate-y-1/2 rounded-full border",
          furo,
        )}
      />
    </div>
  );
}
