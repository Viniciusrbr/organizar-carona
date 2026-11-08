"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

/**
 * Re-renderiza a página no servidor a cada `segundos` (só com a aba visível)
 * e ao voltar para a aba, para as listas se atualizarem sozinhas.
 * O estado do cliente (busca, filtros) é mantido.
 */
export function AtualizacaoAutomatica({
  segundos = 60,
}: {
  segundos?: number;
}) {
  const router = useRouter();

  useEffect(() => {
    const atualizar = () => {
      if (document.visibilityState === "visible") router.refresh();
    };
    const intervalo = setInterval(atualizar, segundos * 1000);
    document.addEventListener("visibilitychange", atualizar);
    return () => {
      clearInterval(intervalo);
      document.removeEventListener("visibilitychange", atualizar);
    };
  }, [router, segundos]);

  return null;
}
