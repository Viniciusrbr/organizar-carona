import type { Database } from "@/lib/database.types";
import { partesEmSaoPaulo } from "@/lib/fuso";
import type { CodigoLocal, MeioTransporte } from "@/lib/planilha/normalizar";

export type Secao = "chegada" | "partida";
export const SECOES: readonly Secao[] = ["chegada", "partida"];

export const NOMES_MEIO: Record<MeioTransporte, string> = {
  aviao: "Avião",
  onibus: "Ônibus",
  carro: "Carro",
  outro: "Outro",
};

export const NOMES_LOCAL: Record<CodigoLocal, string> = {
  GRU: "Aeroporto de Guarulhos (GRU)",
  CGH: "Aeroporto de Congonhas (CGH)",
  VCP: "Aeroporto de Viracopos, Campinas (VCP)",
  TIETE: "Rodoviária Tietê",
  MARIAPOLIS: "Direto na Mariápolis Ginetta",
  OUTRO: "Outro lugar",
};

/** Valores do formulário de viagem (strings, como nos inputs). */
export type ValoresSecao = {
  meio: MeioTransporte | "";
  codigo: CodigoLocal | "";
  local: string;
  data: string; // yyyy-MM-dd, em São Paulo
  hora: string; // HH:mm, em São Paulo
  voo: string;
};

export type ValoresViagem = Record<Secao, ValoresSecao> & {
  observacoes: string;
};

/** Nome do campo no formulário/FormData, ex.: "chegada_data". */
export type CampoSecao = keyof ValoresSecao;
export const nomeCampo = (secao: Secao, campo: CampoSecao) =>
  `${secao}_${campo}`;

const SECAO_VAZIA: ValoresSecao = {
  meio: "",
  codigo: "",
  local: "",
  data: "",
  hora: "",
  voo: "",
};

export const VIAGEM_VAZIA: ValoresViagem = {
  chegada: SECAO_VAZIA,
  partida: SECAO_VAZIA,
  observacoes: "",
};

/** Colunas de viagem comuns a `viagens` e `planilha_registros`. */
type LinhaViagem = Pick<
  Database["public"]["Tables"]["viagens"]["Row"],
  | "chegada_meio"
  | "chegada_codigo"
  | "chegada_local"
  | "chegada_em"
  | "chegada_voo"
  | "partida_meio"
  | "partida_codigo"
  | "partida_local"
  | "partida_em"
  | "partida_voo"
  | "observacoes"
>;

export const COLUNAS_VIAGEM =
  "chegada_meio, chegada_codigo, chegada_local, chegada_em, chegada_voo, partida_meio, partida_codigo, partida_local, partida_em, partida_voo, observacoes";

/**
 * Linha do banco → valores do formulário. Datas e horas são convertidas para
 * São Paulo aqui (no servidor), então o fuso do celular não interfere.
 */
export function valoresDaLinha(linha: LinhaViagem): ValoresViagem {
  const secao = (s: Secao): ValoresSecao => {
    const codigo = linha[`${s}_codigo`] ?? "";
    const { data, hora } = partesEmSaoPaulo(linha[`${s}_em`]);
    return {
      meio: linha[`${s}_meio`] ?? "",
      codigo,
      // o texto livre só é editável quando o local é OUTRO
      local: codigo === "OUTRO" ? (linha[`${s}_local`] ?? "") : "",
      data,
      hora,
      voo: linha[`${s}_voo`] ?? "",
    };
  };
  return {
    chegada: secao("chegada"),
    partida: secao("partida"),
    observacoes: linha.observacoes ?? "",
  };
}

/**
 * `campos_revisao` da planilha (ex.: ["chegada_em", "telefone"]) → nomes dos
 * campos do formulário a destacar (ex.: ["chegada_data", "chegada_hora"]).
 * Campos que não estão no formulário (telefone) são ignorados.
 */
export function camposParaDestacar(camposRevisao: readonly string[]): string[] {
  const destaques = new Set<string>();
  for (const campo of camposRevisao) {
    const [secao, coluna] = campo.split("_") as [string, string | undefined];
    if (campo === "observacoes") {
      destaques.add("observacoes");
      continue;
    }
    if (!SECOES.includes(secao as Secao) || !coluna) continue;
    const s = secao as Secao;
    if (coluna === "em") {
      destaques.add(nomeCampo(s, "data"));
      destaques.add(nomeCampo(s, "hora"));
    } else if (coluna === "codigo" || coluna === "local") {
      destaques.add(nomeCampo(s, "codigo"));
      destaques.add(nomeCampo(s, "local"));
    } else if (coluna === "meio" || coluna === "voo") {
      destaques.add(nomeCampo(s, coluna));
    }
  }
  return [...destaques];
}
