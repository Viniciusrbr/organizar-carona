import { createHash } from "node:crypto";
import { z } from "zod";
import { normalizarTelefone } from "@/lib/telefone";
import { parseCsv } from "./csv";
import {
  chave,
  codigoLocalSchema,
  dataSuspeita,
  limpar,
  meioTransporteSchema,
  normalizarLocal,
  normalizarMeio,
  parseCarimbo,
  parseDataHora,
  respostaVazia,
  temConsentimento,
} from "./normalizar";

/** Prefixos esperados (normalizados) de cada coluna, na ordem do formulário. */
const COLUNAS = [
  ["carimbo", "carimbo de data/hora"],
  ["nome", "nome"],
  ["telefone", "telefone"],
  ["chegada_meio", "meio de transporte da chegada"],
  ["chegada_local", "local de chegada"],
  ["chegada_dia", "dia de chegada"],
  ["chegada_hora", "horario de chegada"],
  ["partida_meio", "meio de transporte de saida"],
  ["partida_local", "local de saida"],
  ["partida_dia", "dia de saida"],
  ["partida_hora", "horario de saida"],
  ["suporte", "precisa de algum suporte"],
  ["autorizacao", "autorizacao para compartilhamento de dados"],
] as const;

type Coluna = (typeof COLUNAS)[number][0];
export type LinhaBruta = Record<Coluna, string>;

const E164 = /^\+[1-9][0-9]{7,14}$/;

/** Formato aceito por sincronizar_planilha (chaves = colunas da tabela). */
export const registroSchema = z.object({
  chave_origem: z.string().min(1),
  carimbo: z.string().nullable(),
  nome: z.string().nullable(),
  telefone: z.string().regex(E164).nullable(),
  telefone_original: z.string().nullable(),
  chegada_meio: meioTransporteSchema.nullable(),
  chegada_local: z.string().nullable(),
  chegada_codigo: codigoLocalSchema.nullable(),
  chegada_em: z.string().nullable(),
  chegada_voo: z.string().nullable(),
  partida_meio: meioTransporteSchema.nullable(),
  partida_local: z.string().nullable(),
  partida_codigo: codigoLocalSchema.nullable(),
  partida_em: z.string().nullable(),
  partida_voo: z.string().nullable(),
  observacoes: z.string().nullable(),
  consentimento: z.literal(true),
  raw: z.record(z.string(), z.string()),
  precisa_revisao: z.boolean(),
  campos_revisao: z.array(z.string()),
});

export type RegistroPlanilha = z.infer<typeof registroSchema>;

export type ResumoPlanilha = {
  /** linhas de dados no CSV (sem o cabeçalho) */
  linhasCsv: number;
  semConsentimento: number;
  /** respostas antigas descartadas por existir outra mais recente da mesma pessoa */
  duplicadasRemovidas: number;
  /** linhas que falharam na validação final (não deveria acontecer) */
  invalidas: number;
  registros: number;
  telefonesNormalizados: number;
  telefonesInvalidos: number;
  precisaRevisao: number;
  camposRevisao: Record<string, number>;
  locaisOutro: { campo: "chegada_local" | "partida_local"; texto: string }[];
  meiosOutro: string[];
};

export class ErroPlanilha extends Error {}

/** Valida o cabeçalho e devolve as linhas de dados como objetos. */
export function lerLinhas(csv: string): LinhaBruta[] {
  const [cabecalho, ...dados] = parseCsv(csv);
  if (!cabecalho || cabecalho.length < COLUNAS.length) {
    throw new ErroPlanilha(
      `CSV inesperado: ${cabecalho?.length ?? 0} colunas (esperado ${COLUNAS.length}).`,
    );
  }
  COLUNAS.forEach(([, prefixo], i) => {
    if (!chave(cabecalho[i]).startsWith(prefixo)) {
      throw new ErroPlanilha(
        `Coluna ${i + 1} inesperada: "${cabecalho[i].slice(0, 60)}" (esperado "${prefixo}").`,
      );
    }
  });

  return dados.map(
    (linha) =>
      Object.fromEntries(
        COLUNAS.map(([nome], i) => [nome, linha[i] ?? ""]),
      ) as LinhaBruta,
  );
}

function hashLinha(nome: string | null, carimbo: string | null): string {
  return createHash("sha256")
    .update(`${nome ?? ""}|${carimbo ?? ""}`)
    .digest("hex")
    .slice(0, 16);
}

/** Converte uma linha da planilha em registro. Não verifica consentimento. */
export function converterLinha(linha: LinhaBruta): RegistroPlanilha {
  const nome = limpar(linha.nome);
  const carimboTexto = limpar(linha.carimbo);
  const telefoneOriginal = limpar(linha.telefone);
  const telefone = telefoneOriginal
    ? normalizarTelefone(telefoneOriginal)
    : null;

  const chegadaMeio = normalizarMeio(limpar(linha.chegada_meio));
  const partidaMeio = normalizarMeio(limpar(linha.partida_meio));
  const chegadaLocal = limpar(linha.chegada_local);
  const partidaLocal = limpar(linha.partida_local);

  const chegadaEm = parseDataHora(
    limpar(linha.chegada_dia),
    limpar(linha.chegada_hora),
  );
  const partidaEm = parseDataHora(
    limpar(linha.partida_dia),
    limpar(linha.partida_hora),
  );

  // campos suspeitos, para destacar na tela de confirmação
  const revisao = new Set<string>();
  if (!telefone) revisao.add("telefone");
  for (const [campo, iso, dia, hora] of [
    ["chegada_em", chegadaEm, linha.chegada_dia, linha.chegada_hora],
    ["partida_em", partidaEm, linha.partida_dia, linha.partida_hora],
  ] as const) {
    const preenchido = limpar(dia) || limpar(hora);
    if (iso ? dataSuspeita(iso) : preenchido) revisao.add(campo);
  }
  if (chegadaEm && partidaEm && partidaEm <= chegadaEm) {
    revisao.add("partida_em");
  }

  const suporte = limpar(linha.suporte);
  const observacoes = [
    respostaVazia(suporte) ? null : suporte,
    chegadaMeio.textoOriginal &&
      `Meio de transporte da chegada: ${chegadaMeio.textoOriginal}`,
    partidaMeio.textoOriginal &&
      `Meio de transporte de saída: ${partidaMeio.textoOriginal}`,
  ].filter(Boolean);

  return {
    chave_origem: telefone ?? `linha:${hashLinha(nome, carimboTexto)}`,
    carimbo: parseCarimbo(carimboTexto),
    nome,
    telefone,
    telefone_original: telefoneOriginal,
    chegada_meio: chegadaMeio.meio,
    chegada_local: chegadaLocal,
    chegada_codigo: normalizarLocal(chegadaLocal),
    chegada_em: chegadaEm,
    chegada_voo: null,
    partida_meio: partidaMeio.meio,
    partida_local: partidaLocal,
    partida_codigo: normalizarLocal(partidaLocal),
    partida_em: partidaEm,
    partida_voo: null,
    observacoes: observacoes.length > 0 ? observacoes.join("\n") : null,
    consentimento: true,
    raw: { ...linha },
    precisa_revisao: revisao.size > 0,
    campos_revisao: [...revisao],
  };
}

/** Mantém, para cada chave_origem, o registro com o carimbo mais recente. */
export function deduplicar(registros: RegistroPlanilha[]): RegistroPlanilha[] {
  const porChave = new Map<string, RegistroPlanilha>();
  for (const r of registros) {
    const atual = porChave.get(r.chave_origem);
    // ISO com o mesmo offset: comparação de string = comparação de data
    if (!atual || (r.carimbo ?? "") >= (atual.carimbo ?? "")) {
      porChave.set(r.chave_origem, r);
    }
  }
  return [...porChave.values()];
}

/**
 * Lê o CSV exportado do Google Forms e devolve os registros prontos para
 * sincronizar_planilha, mais um resumo sem dados pessoais. Função pura.
 */
export function parsePlanilha(csv: string): {
  registros: RegistroPlanilha[];
  resumo: ResumoPlanilha;
} {
  const linhas = lerLinhas(csv);
  const comConsentimento = linhas.filter((l) =>
    temConsentimento(l.autorizacao),
  );

  let invalidas = 0;
  const convertidos: RegistroPlanilha[] = [];
  for (const linha of comConsentimento) {
    const parsed = registroSchema.safeParse(converterLinha(linha));
    if (parsed.success) convertidos.push(parsed.data);
    else invalidas++;
  }

  const registros = deduplicar(convertidos);

  const camposRevisao: Record<string, number> = {};
  const locaisOutro = new Map<string, ResumoPlanilha["locaisOutro"][number]>();
  const meiosOutro = new Set<string>();
  for (const r of registros) {
    for (const c of r.campos_revisao)
      camposRevisao[c] = (camposRevisao[c] ?? 0) + 1;
    if (r.chegada_codigo === "OUTRO" && r.chegada_local) {
      locaisOutro.set(`c:${r.chegada_local}`, {
        campo: "chegada_local",
        texto: r.chegada_local,
      });
    }
    if (r.partida_codigo === "OUTRO" && r.partida_local) {
      locaisOutro.set(`p:${r.partida_local}`, {
        campo: "partida_local",
        texto: r.partida_local,
      });
    }
    for (const campo of ["chegada_meio", "partida_meio"] as const) {
      if (r[campo] === "outro") {
        const original = limpar(
          r.raw[campo === "chegada_meio" ? "chegada_meio" : "partida_meio"],
        );
        if (original) meiosOutro.add(original);
      }
    }
  }

  const telefonesNormalizados = registros.filter((r) => r.telefone).length;

  return {
    registros,
    resumo: {
      linhasCsv: linhas.length,
      semConsentimento: linhas.length - comConsentimento.length,
      duplicadasRemovidas: convertidos.length - registros.length,
      invalidas,
      registros: registros.length,
      telefonesNormalizados,
      telefonesInvalidos: registros.length - telefonesNormalizados,
      precisaRevisao: registros.filter((r) => r.precisa_revisao).length,
      camposRevisao,
      locaisOutro: [...locaisOutro.values()],
      meiosOutro: [...meiosOutro],
    },
  };
}
