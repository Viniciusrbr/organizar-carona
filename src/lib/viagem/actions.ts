"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { relatarErro } from "@/lib/relatar-erro";
import { createClient } from "@/lib/supabase/server";
import {
  errosDaViagem,
  lerFormViagem,
  linhaDaViagem,
  viagemSchema,
} from "@/lib/viagem/schema";

export type EstadoViagem = {
  erro?: string;
  sucesso?: string;
  campos?: Record<string, string>;
};

const ERRO_CAMPOS = "Confira os campos marcados em vermelho.";
const ERRO_GENERICO =
  "Não foi possível salvar agora. Confira sua conexão e tente de novo.";

const registroIdSchema = z.coerce.number().int().positive();

async function usuarioLogado() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const userId = data?.claims?.sub;
  if (!userId) redirect("/login");
  return { supabase, userId };
}

/**
 * Onboarding: se veio `registro_id`, vincula o registro da planilha (a função
 * confere que o telefone é o do usuário) e depois grava em `viagens` os
 * valores do formulário, que a pessoa pode ter corrigido, com confirmado_em.
 */
export async function confirmarViagem(
  _anterior: EstadoViagem,
  formData: FormData,
): Promise<EstadoViagem> {
  const parsed = viagemSchema.safeParse(lerFormViagem(formData));
  if (!parsed.success) {
    return { erro: ERRO_CAMPOS, campos: errosDaViagem(parsed.error) };
  }

  const { supabase, userId } = await usuarioLogado();

  const registroBruto = formData.get("registro_id");
  if (registroBruto) {
    const registro = registroIdSchema.safeParse(registroBruto);
    if (!registro.success) return { erro: ERRO_GENERICO };

    const { error } = await supabase.rpc("vincular_registro_planilha", {
      registro_id: registro.data,
    });
    if (error) {
      // 23505: registro já é de outra pessoa; P0002: telefone não confere
      // (casos esperados: só no log, sem alerta)
      if (error.code === "23505" || error.code === "P0002") {
        console.error("Registro da planilha não vinculado", error.code);
        return {
          erro: "Não conseguimos ligar os dados da planilha à sua conta. Toque em “Esses dados não são meus” e preencha sua viagem.",
        };
      }
      relatarErro("Erro ao vincular registro da planilha", error);
      return { erro: ERRO_GENERICO };
    }
  }

  const { error } = await supabase.from("viagens").upsert(
    {
      user_id: userId,
      ...linhaDaViagem(parsed.data),
      confirmado_em: new Date().toISOString(),
    },
    { onConflict: "user_id" },
  );
  if (error) {
    relatarErro("Erro ao confirmar viagem", error);
    return { erro: ERRO_GENERICO };
  }

  redirect("/proximos");
}

/** /minha-viagem: edita a viagem já confirmada (mantém confirmado_em). */
export async function atualizarViagem(
  _anterior: EstadoViagem,
  formData: FormData,
): Promise<EstadoViagem> {
  const parsed = viagemSchema.safeParse(lerFormViagem(formData));
  if (!parsed.success) {
    return { erro: ERRO_CAMPOS, campos: errosDaViagem(parsed.error) };
  }

  const { supabase, userId } = await usuarioLogado();

  const { data, error } = await supabase
    .from("viagens")
    .update(linhaDaViagem(parsed.data))
    .eq("user_id", userId)
    .not("confirmado_em", "is", null)
    .select("user_id");
  if (error) {
    relatarErro("Erro ao atualizar viagem", error);
    return { erro: ERRO_GENERICO };
  }
  // sem viagem confirmada: volta para o onboarding
  if (data.length === 0) redirect("/boas-vindas");

  return { sucesso: "Viagem atualizada!" };
}
