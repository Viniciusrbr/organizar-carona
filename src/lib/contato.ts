import { partesEmSaoPaulo } from "@/lib/fuso";
import type { CodigoLocal, MeioTransporte } from "@/lib/planilha/normalizar";
import type { Secao } from "@/lib/viagem/campos";

// -----------------------------------------------------------------------------
// Locais com preposição ("chega em GRU", "parte da Rodoviária Tietê")
// -----------------------------------------------------------------------------
const LOCAIS: Record<
  Exclude<CodigoLocal, "OUTRO">,
  { curto: string; em: string; de: string }
> = {
  GRU: { curto: "GRU", em: "em GRU", de: "de GRU" },
  CGH: { curto: "Congonhas", em: "em Congonhas", de: "de Congonhas" },
  VCP: { curto: "Viracopos", em: "em Viracopos", de: "de Viracopos" },
  TIETE: {
    curto: "Rodoviária Tietê",
    em: "na Rodoviária Tietê",
    de: "da Rodoviária Tietê",
  },
  MARIAPOLIS: {
    curto: "Direto na Mariápolis",
    em: "direto na Mariápolis",
    de: "direto da Mariápolis",
  },
};

type Local = { codigo: CodigoLocal | null; local: string | null };

/** Nome curto para cards e filtros: "GRU", "Congonhas", texto livre do OUTRO. */
export function localCurto({ codigo, local }: Local): string | null {
  if (codigo && codigo !== "OUTRO") return LOCAIS[codigo].curto;
  return local?.trim() || null;
}

/** "em GRU" / "de GRU" (null se não houver local). */
export function localComPreposicao(
  { codigo, local }: Local,
  tipo: "em" | "de",
): string | null {
  if (codigo && codigo !== "OUTRO") return LOCAIS[codigo][tipo];
  const texto = local?.trim();
  return texto ? `${tipo} ${texto}` : null;
}

/**
 * Selo "Dados da planilha — podem estar desatualizados": registros da
 * planilha (nunca têm confirmado_em) e viagens de usuários do app criadas a
 * partir da planilha e ainda não confirmadas. Mesma regra nas duas telas.
 */
export function dadosDaPlanilha(confirmadoEm: string | null): boolean {
  return !confirmadoEm;
}

export const NOMES_MEIO_CURTO: Record<MeioTransporte, string> = {
  aviao: "Avião",
  onibus: "Ônibus",
  carro: "Carro",
  outro: "Outro meio",
};

// -----------------------------------------------------------------------------
// Datas e diferenças
// -----------------------------------------------------------------------------
/** Instante → { dia: "19/11", hora: "13:10" } em São Paulo. */
export function diaHora(iso: string | null): { dia: string; hora: string } {
  const { data, hora } = partesEmSaoPaulo(iso);
  if (!data) return { dia: "", hora: "" };
  const [, mes, dia] = data.split("-");
  return { dia: `${dia}/${mes}`, hora };
}

/** 40 → "40 min"; 60 → "1h"; 70 → "1h10". */
export function duracao(minutos: number): string {
  const m = Math.abs(Math.round(minutos));
  if (m < 60) return `${m} min`;
  const h = Math.floor(m / 60);
  const resto = m % 60;
  return resto ? `${h}h${String(resto).padStart(2, "0")}` : `${h}h`;
}

/** "chega 40 min depois de você", "parte 1h10 antes de você". */
export function textoDiferenca(secao: Secao, minutos: number): string {
  const verbo = secao === "chegada" ? "chega" : "parte";
  if (Math.abs(minutos) < 5) return `${verbo} no mesmo horário que você`;
  return `${verbo} ${duracao(minutos)} ${minutos > 0 ? "depois" : "antes"} de você`;
}

// -----------------------------------------------------------------------------
// WhatsApp
// -----------------------------------------------------------------------------
/** "MARIA GABRIELA Souza" → "Maria"; "  pedrão " → "Pedrão". */
export function primeiroNome(nome: string | null): string {
  const primeiro = nome?.trim().split(/\s+/)[0] ?? "";
  if (!primeiro) return "";
  return (
    primeiro.charAt(0).toLocaleUpperCase("pt-BR") +
    primeiro.slice(1).toLocaleLowerCase("pt-BR")
  );
}

export type ContextoContato = {
  nome: string | null;
  secao: Secao | null;
  codigo: CodigoLocal | null;
  local: string | null;
  em: string | null;
};

const INICIO = "Vi no app de caronas do Congresso Gen 2 que você";

/** Mensagem pré-preenchida conforme o contexto (chegada, partida ou geral). */
export function mensagemContato(c: ContextoContato): string {
  const nome = primeiroNome(c.nome);
  const saudacao = nome ? `Oi, ${nome}!` : "Oi!";
  const { dia, hora } = diaHora(c.em);
  const mariapolis = c.codigo === "MARIAPOLIS";

  if (c.secao === "chegada") {
    const onde = localComPreposicao(c, "em");
    if (onde && dia) {
      const fim = mariapolis
        ? "Bora combinar a carona?"
        : "Bora dividir o transporte até a Mariápolis?";
      return `${saudacao} ${INICIO} chega ${onde} no dia ${dia} por volta de ${hora}. ${fim}`;
    }
  }

  if (c.secao === "partida") {
    const onde = localComPreposicao(c, "de");
    if (onde && dia) {
      const fim = mariapolis
        ? "Bora combinar a carona?"
        : "Bora dividir o transporte da Mariápolis até lá?";
      return `${saudacao} ${INICIO} parte ${onde} no dia ${dia} por volta de ${hora}. ${fim}`;
    }
  }

  return `${saudacao} ${INICIO} também vai ao congresso. Bora combinar o transporte até a Mariápolis?`;
}

/** https://wa.me/<telefone sem +>?text=<mensagem>, ou null sem telefone. */
export function linkWhatsApp(
  telefone: string | null,
  mensagem: string,
): string | null {
  const digitos = telefone?.replace(/\D/g, "");
  if (!digitos) return null;
  return `https://wa.me/${digitos}?text=${encodeURIComponent(mensagem)}`;
}
