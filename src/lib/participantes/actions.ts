"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { relatarErro } from "@/lib/relatar-erro";
import { createClient } from "@/lib/supabase/server";

export type ResultadoReivindicacao = { ok: true } | { ok: false; erro: string };

const MENSAGENS: Record<string, string> = {
  nome_diferente: "Não conseguimos confirmar que esse registro é seu",
  registro_indisponivel:
    "Esse registro não está mais disponível. Ele pode já ter sido vinculado.",
  ja_tem_registro: "Sua conta já tem um registro da planilha vinculado.",
};

const ERRO_GENERICO =
  "Não foi possível agora. Confira sua conexão e tente de novo.";

/**
 * "Este sou eu": vincula um registro da planilha à conta mesmo com telefone
 * diferente, se o primeiro nome bater (a checagem é no banco). Não altera a
 * viagem já confirmada; o registro só sai da lista.
 */
export async function reivindicarRegistro(
  registroId: number,
): Promise<ResultadoReivindicacao> {
  const id = z.number().int().positive().safeParse(registroId);
  if (!id.success) return { ok: false, erro: ERRO_GENERICO };

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("reivindicar_registro_por_nome", {
    registro_id: id.data,
  });
  if (error) {
    relatarErro("Erro em reivindicar_registro_por_nome", error);
    return { ok: false, erro: ERRO_GENERICO };
  }
  if (data !== "vinculado") {
    return { ok: false, erro: MENSAGENS[data] ?? ERRO_GENERICO };
  }

  revalidatePath("/proximos");
  revalidatePath("/participantes");
  return { ok: true };
}
