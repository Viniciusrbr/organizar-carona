import { Constants, type Database } from "@/lib/database.types";
import type { Secao } from "@/lib/viagem/campos";

export type StatusCarona = Database["public"]["Enums"]["status_carona"];

export const STATUS_CARONA = Constants.public.Enums.status_carona;
export const STATUS_PADRAO: StatusCarona = "procurando";

export const PESSOAS_MIN = 1;
export const PESSOAS_MAX = 8;

/** Coluna de `viagens` com o status de cada trecho (ida = chegada). */
export const COLUNA_STATUS = {
  chegada: "status_ida",
  partida: "status_volta",
} as const satisfies Record<Secao, string>;

/** Opções do formulário, na voz de quem preenche. */
export const OPCOES_STATUS: Record<StatusCarona, string> = {
  procurando: "Estou procurando carona",
  combinado: "Já combinei minha carona",
  tenho_vagas: "Tenho vagas para oferecer",
  por_conta_propria: "Vou por conta própria",
};

/** Texto do selo nos cards de participantes. */
export const SELOS_STATUS: Record<StatusCarona, string> = {
  procurando: "Procurando carona",
  combinado: "Carona combinada",
  tenho_vagas: "Tem vagas",
  por_conta_propria: "Vai por conta própria",
};

/**
 * Quem já combinou ou vai por conta própria não precisa de carona naquele
 * trecho: fica escondido por padrão nas listas.
 */
export function caronaResolvida(status: StatusCarona | null): boolean {
  return status === "combinado" || status === "por_conta_propria";
}

/** Verdadeiro se há trechos e TODOS já estão resolvidos. */
export function caronaResolvidaEmTudo(
  status: readonly (StatusCarona | null)[],
): boolean {
  return status.length > 0 && status.every(caronaResolvida);
}

/** 1 → "1 pessoa"; 3 → "3 pessoas". */
export function textoPessoas(pessoas: number | null): string {
  const n = Math.max(PESSOAS_MIN, pessoas ?? PESSOAS_MIN);
  return n === 1 ? "1 pessoa" : `${n} pessoas`;
}

export type SeloStatus = { trecho?: string; status: StatusCarona };

/**
 * Selos de ida e volta para a lista geral. Se os dois forem iguais, vira um
 * selo só ("Ida e volta").
 */
export function selosIdaVolta(
  ida: StatusCarona | null,
  volta: StatusCarona | null,
): SeloStatus[] {
  const i = ida ?? STATUS_PADRAO;
  const v = volta ?? STATUS_PADRAO;
  if (i === v) return [{ trecho: "Ida e volta", status: i }];
  return [
    { trecho: "Ida", status: i },
    { trecho: "Volta", status: v },
  ];
}
