import { AtualizacaoAutomatica } from "@/components/atualizacao-automatica";
import {
  dadosDaPlanilha,
  diaHora,
  linkWhatsApp,
  localCurto,
  mensagemContato,
  NOMES_MEIO_CURTO,
} from "@/lib/contato";
import { origemDestino } from "@/lib/contatos/clique";
import { partesEmSaoPaulo } from "@/lib/fuso";
import { relatarErro } from "@/lib/relatar-erro";
import { createClient } from "@/lib/supabase/server";
import { chave } from "@/lib/texto";
import type { Secao } from "@/lib/viagem/campos";
import { obterUsuarioId } from "@/lib/viagem/dados";
import { STATUS_PADRAO } from "@/lib/viagem/status";
import { ListaParticipantes, type Participante, type Trecho } from "./lista";

export default async function ParticipantesPage() {
  const userId = await obterUsuarioId();
  const supabase = await createClient();

  // registros da planilha têm user_id null: "neq" sozinho os excluiria
  const { data, error } = await supabase
    .from("participantes_lista")
    .select("*")
    .or(`user_id.is.null,user_id.neq.${userId}`)
    .order("nome");
  if (error) relatarErro("Erro em participantes_lista", error);

  type Linha = NonNullable<typeof data>[number];

  const trecho = (l: Linha, s: Secao): Trecho | null => {
    const codigo = l[`${s}_codigo`];
    const em = l[`${s}_em`];
    const local = localCurto({ codigo, local: l[`${s}_local`] });
    if (!local && !em) return null;
    const meio = l[`${s}_meio`];
    const { dia, hora } = diaHora(em);
    return {
      codigo,
      data: partesEmSaoPaulo(em).data,
      texto: [
        local ?? "Local não informado",
        dia ? `${dia} às ${hora}` : null,
        meio
          ? [NOMES_MEIO_CURTO[meio], l[`${s}_voo`]].filter(Boolean).join(" ")
          : null,
      ]
        .filter(Boolean)
        .join(" · "),
    };
  };

  const participantes: Participante[] = (data ?? []).map((l) => {
    // contexto da mensagem: a chegada, se houver; senão a partida
    const secao: Secao | null = l.chegada_em
      ? "chegada"
      : l.partida_em
        ? "partida"
        : null;
    return {
      id: l.user_id ?? `planilha-${l.registro_id}`,
      registroId: l.origem === "planilha" ? l.registro_id : null,
      origem: origemDestino(l.origem),
      nome: l.nome,
      chaveNome: chave(l.nome ?? ""),
      planilha: dadosDaPlanilha(l.confirmado_em),
      precisaRevisao: Boolean(l.precisa_revisao),
      chegada: trecho(l, "chegada"),
      partida: trecho(l, "partida"),
      observacoes: l.observacoes,
      // planilha: a view já devolve "procurando" e grupo de 1
      statusIda: l.status_ida ?? STATUS_PADRAO,
      statusVolta: l.status_volta ?? STATUS_PADRAO,
      pessoas: l.pessoas_no_grupo ?? 1,
      contato: linkWhatsApp(
        l.telefone,
        mensagemContato({
          nome: l.nome,
          secao,
          codigo: secao ? l[`${secao}_codigo`] : null,
          local: secao ? l[`${secao}_local`] : null,
          em: secao ? l[`${secao}_em`] : null,
        }),
      ),
    };
  });

  return (
    <main className="mx-auto flex w-full max-w-xl flex-1 flex-col gap-6 px-4 py-6">
      <AtualizacaoAutomatica />
      <header className="grid gap-1">
        <h1 className="text-3xl font-extrabold">Participantes</h1>
        <p className="text-muted-foreground">
          Todo mundo que vai ao congresso e já está na lista.
        </p>
      </header>
      {error ? (
        <p className="rounded-3xl border bg-card/60 px-5 py-8 text-center text-sm text-muted-foreground">
          Não foi possível carregar a lista agora. Tente de novo em instantes.
        </p>
      ) : (
        <ListaParticipantes participantes={participantes} />
      )}
    </main>
  );
}
