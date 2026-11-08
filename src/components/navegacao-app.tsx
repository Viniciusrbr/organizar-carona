"use client";

import { cn } from "cn";
import { type LucideIcon, Luggage, Radar, Users } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

const ITENS: { href: string; rotulo: string; icone: LucideIcon }[] = [
  { href: "/proximos", rotulo: "Próximos", icone: Radar },
  { href: "/participantes", rotulo: "Participantes", icone: Users },
  { href: "/minha-viagem", rotulo: "Minha viagem", icone: Luggage },
];

function useAtivo() {
  const pathname = usePathname();
  return (href: string) => pathname === href || pathname.startsWith(`${href}/`);
}

/** Desktop: links no cabeçalho. */
export function NavegacaoTopo() {
  const ativo = useAtivo();
  return (
    <nav
      aria-label="Principal"
      className="hidden flex-1 gap-1 text-sm font-medium md:flex"
    >
      {ITENS.map(({ href, rotulo }) => (
        <Link
          key={href}
          href={href}
          aria-current={ativo(href) ? "page" : undefined}
          className="rounded-lg px-3 py-2 text-muted-foreground hover:bg-muted hover:text-foreground aria-[current=page]:bg-muted aria-[current=page]:text-foreground"
        >
          {rotulo}
        </Link>
      ))}
    </nav>
  );
}

/** Celular: barra inferior fixa. */
export function NavegacaoInferior() {
  const ativo = useAtivo();
  return (
    <nav
      aria-label="Principal"
      className="fixed inset-x-0 bottom-0 z-20 border-t bg-background/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden"
    >
      <ul className="grid grid-cols-3">
        {ITENS.map(({ href, rotulo, icone: Icone }) => (
          <li key={href}>
            <Link
              href={href}
              aria-current={ativo(href) ? "page" : undefined}
              className={cn(
                "flex h-16 flex-col items-center justify-center gap-1 text-xs font-medium text-muted-foreground",
                "aria-[current=page]:text-primary",
              )}
            >
              <Icone className="size-5" aria-hidden />
              {rotulo}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
