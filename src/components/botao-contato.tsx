"use client";

import type { ReactNode } from "react";
import type { CliqueContato } from "@/lib/contatos/clique";

const URL_CLIQUES = "/api/contatos-cliques";

/**
 * Registra o clique sem atrasar a abertura do WhatsApp: sendBeacon só
 * enfileira o envio (sobrevive à troca de página) e o link segue o fluxo
 * normal, sem preventDefault nem await. Falhas são ignoradas.
 */
function registrarClique(clique: CliqueContato) {
  try {
    const corpo = JSON.stringify(clique);
    const blob = new Blob([corpo], { type: "application/json" });
    if (navigator.sendBeacon?.(URL_CLIQUES, blob)) return;
    void fetch(URL_CLIQUES, {
      method: "POST",
      body: corpo,
      headers: { "content-type": "application/json" },
      keepalive: true,
    }).catch(() => {});
  } catch {
    // estatística não pode quebrar o contato
  }
}

export function BotaoContato({
  href,
  clique,
  className,
  children,
}: {
  href: string;
  clique: CliqueContato;
  className?: string;
  children: ReactNode;
}) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className={className}
      onClick={() => registrarClique(clique)}
    >
      {children}
    </a>
  );
}
