import { z } from "zod";

/**
 * Clique em "Entrar em contato" (tabela contatos_cliques). Não leva telefone
 * nem quem é o destino: só a origem do destino e a aba.
 */
export const cliqueContatoSchema = z.strictObject({
  origem: z.enum(["app", "planilha"]),
  aba: z.enum(["proximos", "participantes"]),
});

export type CliqueContato = z.infer<typeof cliqueContatoSchema>;

/** `origem` vem das views como texto livre; tudo que não é planilha é app. */
export function origemDestino(origem: string | null): CliqueContato["origem"] {
  return origem === "planilha" ? "planilha" : "app";
}
