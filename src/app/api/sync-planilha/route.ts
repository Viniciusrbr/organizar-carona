import { timingSafeEqual } from "node:crypto";
import { type NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import type { Json } from "@/lib/database.types";
import { parsePlanilha } from "@/lib/planilha/parser";
import { relatarErro } from "@/lib/relatar-erro";
import { createAdminClient } from "@/lib/supabase/admin";

export const maxDuration = 60;

/** O CSV precisa ter pelo menos esta fração das linhas da última sincronização para remover ausentes. */
const PROPORCAO_MINIMA_REMOCAO = 0.8;

const resultadoSyncSchema = z.object({
  recebidos: z.number(),
  inseridos: z.number(),
  atualizados: z.number(),
  ignorados: z.number(),
});

function segredoValido(recebido: string | null): boolean {
  const esperado = process.env.SYNC_SECRET;
  if (!esperado || !recebido) return false;
  const a = Buffer.from(recebido);
  const b = Buffer.from(esperado);
  return a.length === b.length && timingSafeEqual(a, b);
}

async function baixarCsv(): Promise<string> {
  const url = process.env.PLANILHA_CSV_URL;
  if (!url) throw new Error("PLANILHA_CSV_URL não definida");

  // o export do Google responde com redirect para googleusercontent.com
  const res = await fetch(url, {
    redirect: "follow",
    cache: "no-store",
    headers: { accept: "text/csv" },
    signal: AbortSignal.timeout(20_000),
  });
  if (!res.ok) {
    throw new Error(`Download da planilha falhou: HTTP ${res.status}`);
  }
  const tipo = res.headers.get("content-type") ?? "";
  if (!tipo.includes("text/csv")) {
    // ex.: página de login do Google quando a planilha deixa de ser pública
    throw new Error(`Download da planilha devolveu "${tipo}" em vez de CSV`);
  }
  return res.text();
}

/**
 * POST /api/sync-planilha (header x-sync-secret).
 * ?dry_run=1 baixa e processa a planilha sem gravar nada.
 */
export async function POST(request: NextRequest) {
  if (!segredoValido(request.headers.get("x-sync-secret"))) {
    return NextResponse.json({ erro: "Não autorizado" }, { status: 401 });
  }

  const dryRun = request.nextUrl.searchParams.get("dry_run") === "1";

  if (dryRun) {
    try {
      const { resumo } = parsePlanilha(await baixarCsv());
      return NextResponse.json({ dryRun: true, resumo });
    } catch (erro) {
      relatarErro("Sync (dry run) falhou", erro);
      return NextResponse.json({ erro: mensagem(erro) }, { status: 500 });
    }
  }

  const admin = createAdminClient();

  const { data: execucao, error: erroExecucao } = await admin
    .from("sync_execucoes")
    .insert({})
    .select("id")
    .single();
  if (erroExecucao) {
    relatarErro("Não foi possível registrar a execução", erroExecucao);
    return NextResponse.json(
      { erro: "Não foi possível registrar a execução" },
      { status: 500 },
    );
  }

  try {
    const { registros, resumo } = parsePlanilha(await baixarCsv());

    const { data: anterior, error: erroAnterior } = await admin
      .from("sync_execucoes")
      .select("linhas_csv")
      .is("erro", null)
      .not("finalizado_em", "is", null)
      .neq("id", execucao.id)
      .order("iniciado_em", { ascending: false })
      .limit(1)
      .maybeSingle();
    if (erroAnterior) throw erroAnterior;

    const { data: dadosSync, error: erroSync } = await admin.rpc(
      "sincronizar_planilha",
      { registros: registros as unknown as Json },
    );
    if (erroSync) throw erroSync;
    const sync = resultadoSyncSchema.parse(dadosSync);

    // remoção de ausentes, protegida contra CSV vazio ou parcial
    const linhasAnteriores = anterior?.linhas_csv ?? null;
    let removidos = 0;
    let motivoRemocaoPulada: string | null = null;
    if (registros.length === 0) {
      motivoRemocaoPulada = "CSV sem registros válidos";
    } else if (
      linhasAnteriores !== null &&
      resumo.linhasCsv < linhasAnteriores * PROPORCAO_MINIMA_REMOCAO
    ) {
      motivoRemocaoPulada = `CSV com ${resumo.linhasCsv} linhas, menos de ${PROPORCAO_MINIMA_REMOCAO * 100}% das ${linhasAnteriores} da última sincronização`;
    } else {
      const { data, error } = await admin.rpc("remover_ausentes_planilha", {
        chaves: registros.map((r) => r.chave_origem),
      });
      if (error) throw error;
      removidos = data;
    }

    const resultado = {
      linhasCsv: resumo.linhasCsv,
      registros: registros.length,
      ...sync,
      removidos,
      remocaoPulada: motivoRemocaoPulada !== null,
      motivoRemocaoPulada,
    };

    await admin
      .from("sync_execucoes")
      .update({
        finalizado_em: new Date().toISOString(),
        linhas_csv: resumo.linhasCsv,
        registros: registros.length,
        inseridos: sync.inseridos,
        atualizados: sync.atualizados,
        ignorados: sync.ignorados,
        removidos,
        remocao_pulada: motivoRemocaoPulada !== null,
        motivo_remocao_pulada: motivoRemocaoPulada,
        resumo: resumo as unknown as Json,
      })
      .eq("id", execucao.id);

    return NextResponse.json({ ...resultado, resumo });
  } catch (erro) {
    relatarErro("Sync da planilha falhou", erro);
    await admin
      .from("sync_execucoes")
      .update({
        finalizado_em: new Date().toISOString(),
        erro: mensagem(erro),
      })
      .eq("id", execucao.id);
    return NextResponse.json({ erro: mensagem(erro) }, { status: 500 });
  }
}

function mensagem(erro: unknown): string {
  if (erro instanceof Error) return erro.message;
  if (erro && typeof erro === "object" && "message" in erro) {
    return String(erro.message);
  }
  return String(erro);
}
