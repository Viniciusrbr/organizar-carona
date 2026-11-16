import { z } from "zod";
import { Constants, type TablesUpdate } from "@/lib/database.types";
import { dataBr, instanteDeSaoPaulo } from "@/lib/fuso";
import { JANELA_EVENTO } from "@/lib/planilha/normalizar";
import { NOMES_LOCAL, nomeCampo, type SECOES } from "@/lib/viagem/campos";
import {
  PESSOAS_MAX,
  PESSOAS_MIN,
  STATUS_CARONA,
  STATUS_PADRAO,
} from "@/lib/viagem/status";

/** Campo ausente do form (string vazia) vira o padrão do banco. */
const comPadrao = <T extends z.ZodType>(padrao: string, schema: T) =>
  z.preprocess((v) => (v === "" ? padrao : v), schema);

const ERRO_PESSOAS = `Escolha de ${PESSOAS_MIN} a ${PESSOAS_MAX} pessoas.`;

const secaoSchema = z
  .object({
    meio: z.enum(Constants.public.Enums.meio_transporte, {
      error: "Escolha o meio de transporte.",
    }),
    codigo: z.enum(Constants.public.Enums.codigo_local, {
      error: "Escolha o local.",
    }),
    local: z
      .string()
      .trim()
      .max(200, { error: "Use no máximo 200 caracteres." }),
    data: z
      .string()
      .trim()
      .regex(/^\d{4}-\d{2}-\d{2}$/, { error: "Informe a data." }),
    hora: z
      .string()
      .trim()
      .regex(/^\d{2}:\d{2}(:\d{2})?$/, { error: "Informe o horário." }),
    voo: z.string().trim().max(60, { error: "Use no máximo 60 caracteres." }),
    status: comPadrao(
      STATUS_PADRAO,
      z.enum(STATUS_CARONA, { error: "Escolha como está sua carona." }),
    ),
  })
  .superRefine((s, ctx) => {
    if (s.codigo === "OUTRO" && !s.local) {
      ctx.addIssue({
        code: "custom",
        path: ["local"],
        message: "Diga qual é o lugar.",
      });
    }
    if (!instanteDeSaoPaulo(s.data, s.hora)) {
      ctx.addIssue({
        code: "custom",
        path: ["data"],
        message: "Data ou horário inválido.",
      });
    } else if (s.data < JANELA_EVENTO.inicio || s.data > JANELA_EVENTO.fim) {
      ctx.addIssue({
        code: "custom",
        path: ["data"],
        message: `Escolha uma data entre ${dataBr(JANELA_EVENTO.inicio)} e ${dataBr(JANELA_EVENTO.fim)}.`,
      });
    }
  })
  .transform((s) => ({
    meio: s.meio,
    codigo: s.codigo,
    // local conhecido: guarda o nome amigável; OUTRO: o texto da pessoa
    local: s.codigo === "OUTRO" ? s.local : NOMES_LOCAL[s.codigo],
    // já validado no superRefine
    em: instanteDeSaoPaulo(s.data, s.hora) as string,
    voo: s.meio === "aviao" && s.voo ? s.voo : null,
    status: s.status,
  }));

export const viagemSchema = z
  .object({
    chegada: secaoSchema,
    partida: secaoSchema,
    observacoes: z
      .string()
      .trim()
      .max(1000, { error: "Use no máximo 1000 caracteres." })
      .transform((v) => v || null),
    pessoas_no_grupo: comPadrao(
      String(PESSOAS_MIN),
      z.coerce
        .number({ error: ERRO_PESSOAS })
        .int({ error: ERRO_PESSOAS })
        .min(PESSOAS_MIN, { error: ERRO_PESSOAS })
        .max(PESSOAS_MAX, { error: ERRO_PESSOAS }),
    ),
  })
  .superRefine((v, ctx) => {
    if (new Date(v.partida.em) <= new Date(v.chegada.em)) {
      ctx.addIssue({
        code: "custom",
        path: ["partida", "data"],
        message: "A partida precisa ser depois da chegada.",
      });
    }
  });

export type ViagemValidada = z.output<typeof viagemSchema>;

/** FormData do ViagemForm → objeto aninhado para o viagemSchema. */
export function lerFormViagem(formData: FormData) {
  const valor = (nome: string) => {
    const v = formData.get(nome);
    return typeof v === "string" ? v : "";
  };
  const secao = (s: (typeof SECOES)[number]) => ({
    meio: valor(nomeCampo(s, "meio")),
    codigo: valor(nomeCampo(s, "codigo")),
    local: valor(nomeCampo(s, "local")),
    data: valor(nomeCampo(s, "data")),
    hora: valor(nomeCampo(s, "hora")),
    voo: valor(nomeCampo(s, "voo")),
    status: valor(nomeCampo(s, "status")),
  });
  return {
    chegada: secao("chegada"),
    partida: secao("partida"),
    observacoes: valor("observacoes"),
    pessoas_no_grupo: valor("pessoas_no_grupo"),
  };
}

/** Erros do zod → { "chegada_data": "Informe a data.", ... } (nomes do form). */
export function errosDaViagem(erro: z.ZodError): Record<string, string> {
  const campos: Record<string, string> = {};
  for (const issue of erro.issues) {
    const nome = issue.path.map(String).join("_");
    if (nome && !(nome in campos)) campos[nome] = issue.message;
  }
  return campos;
}

/** Viagem validada → colunas de `viagens`. */
export function linhaDaViagem(v: ViagemValidada) {
  return {
    chegada_meio: v.chegada.meio,
    chegada_codigo: v.chegada.codigo,
    chegada_local: v.chegada.local,
    chegada_em: v.chegada.em,
    chegada_voo: v.chegada.voo,
    partida_meio: v.partida.meio,
    partida_codigo: v.partida.codigo,
    partida_local: v.partida.local,
    partida_em: v.partida.em,
    partida_voo: v.partida.voo,
    observacoes: v.observacoes,
    status_ida: v.chegada.status,
    status_volta: v.partida.status,
    pessoas_no_grupo: v.pessoas_no_grupo,
  } satisfies TablesUpdate<"viagens">;
}
