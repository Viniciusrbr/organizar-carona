import { z } from "zod";
import { Constants, type Database } from "@/lib/database.types";

export type CodigoLocal = Database["public"]["Enums"]["codigo_local"];
export type MeioTransporte = Database["public"]["Enums"]["meio_transporte"];

export const codigoLocalSchema = z.enum(Constants.public.Enums.codigo_local);
export const meioTransporteSchema = z.enum(
  Constants.public.Enums.meio_transporte,
);

/** Minúsculas, sem acentos, espaços colapsados e aparados. */
export function chave(texto: string): string {
  return texto
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}

/** Apara espaços e colapsa espaços internos; "" vira null. */
export function limpar(texto: string | undefined): string | null {
  const t = (texto ?? "").replace(/\s+/g, " ").trim();
  return t === "" ? null : t;
}

// -----------------------------------------------------------------------------
// Locais
// -----------------------------------------------------------------------------
const PADROES_LOCAL: { codigo: CodigoLocal; regex: RegExp }[] = [
  // "Guarulhos", "GRU GUARULHOS, BRASIL", "Guarulhos (GRU)"
  { codigo: "GRU", regex: /guarulhos|\bgru\b/g },
  // "Congonhas", "Conhonhas" (erro de digitação), "CGH"
  { codigo: "CGH", regex: /con[gh]onhas|\bcgh\b/g },
  // "Viracopos", "Vira Copos / Campinaa", "Campinas"
  { codigo: "VCP", regex: /vira ?copos|\bvcp\b|campina/g },
  // "Rodoviária Tietê", "Terminal Rodoviário"
  { codigo: "TIETE", regex: /tiete|rodoviari/g },
  // "Mariápolis Ginetta", "Centro mariapoles"
  { codigo: "MARIAPOLIS", regex: /mariap|ginetta/g },
];

/**
 * Converte o texto livre de local em codigo_local.
 * Se o texto descreve um trajeto ("Da Mariápolis Ginetta para o aeroporto de
 * Guarulhos", "Mariapolis 》 Viracopos"), usa o outro ponto além da Mariápolis
 * (o aeroporto/rodoviária). Com dois aeroportos, usa o que aparece por último
 * (o destino). Retorna null se o texto estiver vazio e um valor validado contra
 * o enum (com fallback OUTRO) caso contrário.
 */
export function normalizarLocal(texto: string | null): CodigoLocal | null {
  if (!texto) return null;
  const t = chave(texto);

  const encontrados: { codigo: CodigoLocal; posicao: number }[] = [];
  for (const { codigo, regex } of PADROES_LOCAL) {
    for (const m of t.matchAll(regex)) {
      encontrados.push({ codigo, posicao: m.index ?? 0 });
    }
  }

  const terminais = encontrados
    .filter((e) => e.codigo !== "MARIAPOLIS")
    .sort((a, b) => a.posicao - b.posicao);

  let candidato: string = "OUTRO";
  if (terminais.length > 0) {
    candidato = terminais[terminais.length - 1].codigo;
  } else if (encontrados.length > 0) {
    candidato = "MARIAPOLIS";
  }

  const parsed = codigoLocalSchema.safeParse(candidato);
  return parsed.success ? parsed.data : "OUTRO";
}

// -----------------------------------------------------------------------------
// Meio de transporte
// -----------------------------------------------------------------------------
const MEIOS: Record<string, string> = {
  aviao: "aviao",
  onibus: "onibus",
  carro: "carro",
  outro: "outro",
};

/**
 * Converte o texto do meio de transporte para o enum. Qualquer coisa fora do
 * padrão ("Avião + uber", "Ficarei mais dias", um parágrafo) vira "outro" e o
 * texto original é devolvido em `textoOriginal` para ir para observações.
 */
export function normalizarMeio(texto: string | null): {
  meio: MeioTransporte | null;
  textoOriginal: string | null;
} {
  if (!texto) return { meio: null, textoOriginal: null };
  const candidato = MEIOS[chave(texto)] ?? texto;
  const parsed = meioTransporteSchema.safeParse(candidato);
  return parsed.success
    ? { meio: parsed.data, textoOriginal: null }
    : { meio: "outro", textoOriginal: texto };
}

// -----------------------------------------------------------------------------
// Datas (fuso America/Sao_Paulo: UTC-3 fixo, sem horário de verão desde 2019)
// -----------------------------------------------------------------------------
const OFFSET_SP = "-03:00";

function dataValida(ano: number, mes: number, dia: number): boolean {
  const d = new Date(Date.UTC(ano, mes - 1, dia));
  return (
    d.getUTCFullYear() === ano &&
    d.getUTCMonth() === mes - 1 &&
    d.getUTCDate() === dia
  );
}

const p2 = (n: number) => String(n).padStart(2, "0");

/**
 * "19/11/2026" + "13:10:00" → "2026-11-19T13:10:00-03:00".
 * Hora pode vir como HH:mm ou HH:mm:ss. Retorna null se inválido.
 */
export function parseDataHora(
  data: string | null,
  hora: string | null,
): string | null {
  if (!data || !hora) return null;
  const d = data.trim().match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  const h = hora.trim().match(/^(\d{1,2}):(\d{2})(?::(\d{2}))?$/);
  if (!d || !h) return null;

  const [dia, mes, ano] = [Number(d[1]), Number(d[2]), Number(d[3])];
  const [hh, mm, ss] = [Number(h[1]), Number(h[2]), Number(h[3] ?? 0)];
  if (!dataValida(ano, mes, dia) || hh > 23 || mm > 59 || ss > 59) return null;

  return `${ano}-${p2(mes)}-${p2(dia)}T${p2(hh)}:${p2(mm)}:${p2(ss)}${OFFSET_SP}`;
}

/** "18/09/2026 12:32:32" → ISO com fuso de São Paulo. */
export function parseCarimbo(carimbo: string | null): string | null {
  if (!carimbo) return null;
  const [data, hora] = carimbo.trim().split(/\s+/);
  return parseDataHora(data ?? null, hora ?? null);
}

/** Janela de datas plausíveis do evento (inclusive), no fuso de São Paulo. */
export const JANELA_EVENTO = { inicio: "2026-11-15", fim: "2026-11-30" };

/** Data fora da janela do evento ou hora 00:00:00 (provável não preenchida). */
export function dataSuspeita(iso: string): boolean {
  const dia = iso.slice(0, 10);
  const hora = iso.slice(11, 19);
  return (
    dia < JANELA_EVENTO.inicio || dia > JANELA_EVENTO.fim || hora === "00:00:00"
  );
}

// -----------------------------------------------------------------------------
// Consentimento e observações
// -----------------------------------------------------------------------------
/** "Li e concordo com o compartilhamento..." → true. */
export function temConsentimento(texto: string | null): boolean {
  if (!texto) return false;
  const t = chave(texto);
  return (
    /\b(concordo|autorizo)\b/.test(t) && !/\bnao (concordo|autorizo)\b/.test(t)
  );
}

const RESPOSTAS_VAZIAS = new Set([
  "nao",
  "n",
  "nao.",
  ".",
  "-",
  "n/a",
  "nenhum",
  "nenhuma",
  "nada",
]);

/** Resposta de "Precisa de algum suporte?" que não diz nada ("Não", "."). */
export function respostaVazia(texto: string | null): boolean {
  return !texto || RESPOSTAS_VAZIAS.has(chave(texto));
}
