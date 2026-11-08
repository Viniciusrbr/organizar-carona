import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";

export type UltimaSync = {
  iniciadoEm: string;
  finalizadoEm: string | null;
  erro: string | null;
  linhasCsv: number | null;
  inseridos: number | null;
  atualizados: number | null;
  removidos: number | null;
  motivoRemocaoPulada: string | null;
};

export type DadosPainel = {
  cadastros: number;
  viagensConfirmadas: number;
  planilhaLivres: number;
  planilhaReivindicados: number;
  cliquesTotal: number;
  /** Mais recente primeiro; dia em yyyy-MM-dd (São Paulo). */
  cliquesPorDia: { dia: string; total: number }[];
  ultimaSync: UltimaSync | null;
};

type Contagem = PromiseLike<{ count: number | null; error: unknown }>;

async function contar(consulta: Contagem): Promise<number> {
  const { count, error } = await consulta;
  if (error) throw error;
  return count ?? 0;
}

/**
 * Números do /admin. Usa a secret key (ignora o RLS): só chamar depois de
 * exigirAdmin(). Só contagens e a última sync; nenhum dado pessoal.
 */
export async function obterDadosPainel(): Promise<DadosPainel> {
  const admin = createAdminClient();
  const cabecalho = { count: "exact", head: true } as const;

  const [
    cadastros,
    viagensConfirmadas,
    planilhaLivres,
    planilhaReivindicados,
    cliquesTotal,
    porDia,
    sync,
  ] = await Promise.all([
    contar(admin.from("profiles").select("*", cabecalho)),
    contar(
      admin
        .from("viagens")
        .select("*", cabecalho)
        .not("confirmado_em", "is", null),
    ),
    contar(
      admin
        .from("planilha_registros")
        .select("*", cabecalho)
        .is("user_id", null),
    ),
    contar(
      admin
        .from("planilha_registros")
        .select("*", cabecalho)
        .not("user_id", "is", null),
    ),
    contar(admin.from("contatos_cliques").select("*", cabecalho)),
    admin.rpc("contatos_cliques_por_dia"),
    admin
      .from("sync_execucoes")
      .select(
        "iniciado_em, finalizado_em, erro, linhas_csv, inseridos, atualizados, removidos, motivo_remocao_pulada",
      )
      .order("iniciado_em", { ascending: false })
      .limit(1)
      .maybeSingle(),
  ]);

  if (porDia.error) throw porDia.error;
  if (sync.error) throw sync.error;

  const s = sync.data;
  return {
    cadastros,
    viagensConfirmadas,
    planilhaLivres,
    planilhaReivindicados,
    cliquesTotal,
    cliquesPorDia: porDia.data ?? [],
    ultimaSync: s
      ? {
          iniciadoEm: s.iniciado_em,
          finalizadoEm: s.finalizado_em,
          erro: s.erro,
          linhasCsv: s.linhas_csv,
          inseridos: s.inseridos,
          atualizados: s.atualizados,
          removidos: s.removidos,
          motivoRemocaoPulada: s.motivo_remocao_pulada,
        }
      : null,
  };
}
