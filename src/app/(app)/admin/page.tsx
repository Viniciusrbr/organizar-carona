import { cn } from "cn";
import {
  ArrowLeft,
  CircleAlert,
  CircleCheck,
  FileSpreadsheet,
  Loader,
  MessageCircle,
  PlaneLanding,
  UserPlus,
} from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { Marca } from "@/components/marca";
import { exigirAdmin } from "@/lib/admin/acesso";
import {
  type DadosPainel,
  obterDadosPainel,
  type UltimaSync,
} from "@/lib/admin/painel";
import { partesEmSaoPaulo } from "@/lib/fuso";
import { relatarErro } from "@/lib/relatar-erro";

// Sem `metadata` de propósito: para quem não é admin a rota é um 404 comum.

const numero = (n: number) => n.toLocaleString("pt-BR");

const DIAS_SEMANA = ["dom", "seg", "ter", "qua", "qui", "sex", "sáb"];

/** "2026-11-19" → "19/11 · qui". */
function rotuloDia(dia: string): string {
  const [ano, mes, d] = dia.split("-").map(Number);
  const semana = DIAS_SEMANA[new Date(Date.UTC(ano, mes - 1, d)).getUTCDay()];
  return `${String(d).padStart(2, "0")}/${String(mes).padStart(2, "0")} · ${semana}`;
}

/** Instante → "08/11 às 14:30" em São Paulo. */
function quando(iso: string): string {
  const { data, hora } = partesEmSaoPaulo(iso);
  const [, mes, dia] = data.split("-");
  return `${dia}/${mes} às ${hora}`;
}

export default async function AdminPage() {
  await exigirAdmin();

  let dados: DadosPainel | null = null;
  try {
    dados = await obterDadosPainel();
  } catch (erro) {
    relatarErro("Erro ao carregar o painel admin", erro);
  }

  return (
    <main className="bg-amanhecer flex flex-1 flex-col">
      <div className="mx-auto flex w-full max-w-xl flex-1 flex-col gap-6 px-4 py-6">
        <header className="flex items-center justify-between gap-3">
          <Marca compacta />
          <Link
            href="/proximos"
            className="inline-flex h-11 items-center gap-1.5 rounded-xl px-3 text-sm font-medium text-muted-foreground outline-none hover:bg-muted hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            <ArrowLeft className="size-4" aria-hidden />
            Voltar ao app
          </Link>
        </header>

        <div className="grid gap-1">
          <h1 className="text-3xl font-extrabold">Painel</h1>
          <p className="text-sm text-muted-foreground">
            Visível só para os e-mails de ADMIN_EMAILS. Atualize a página para
            ver os números novos.
          </p>
        </div>

        {dados ? (
          <Conteudo dados={dados} />
        ) : (
          <p className="rounded-3xl border bg-card/60 px-5 py-8 text-center text-sm text-muted-foreground">
            Não foi possível carregar os números agora. O erro foi enviado ao
            Sentry.
          </p>
        )}
      </div>
    </main>
  );
}

function Conteudo({ dados }: { dados: DadosPainel }) {
  const totalPlanilha = dados.planilhaLivres + dados.planilhaReivindicados;
  const maiorDia = Math.max(1, ...dados.cliquesPorDia.map((d) => d.total));

  return (
    <>
      <section aria-label="Pessoas" className="grid grid-cols-2 gap-3">
        <Numero
          icone={UserPlus}
          rotulo="Cadastros"
          valor={dados.cadastros}
          detalhe="contas no app"
        />
        <Numero
          icone={PlaneLanding}
          rotulo="Viagens confirmadas"
          valor={dados.viagensConfirmadas}
          detalhe={
            dados.cadastros > 0
              ? `${Math.round((dados.viagensConfirmadas / dados.cadastros) * 100)}% dos cadastros`
              : "—"
          }
        />
      </section>

      <Cartao titulo="Registros da planilha" icone={FileSpreadsheet}>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <p className="text-3xl font-extrabold tabular-nums">
              {numero(dados.planilhaLivres)}
            </p>
            <p className="text-sm text-muted-foreground">livres</p>
          </div>
          <div>
            <p className="text-3xl font-extrabold tabular-nums">
              {numero(dados.planilhaReivindicados)}
            </p>
            <p className="text-sm text-muted-foreground">reivindicados</p>
          </div>
        </div>
        {totalPlanilha > 0 && (
          <div
            className="flex h-2.5 overflow-hidden rounded-full bg-muted"
            role="img"
            aria-label={`${dados.planilhaReivindicados} de ${totalPlanilha} registros reivindicados`}
          >
            <div
              className="bg-primary"
              style={{
                width: `${(dados.planilhaReivindicados / totalPlanilha) * 100}%`,
              }}
            />
          </div>
        )}
      </Cartao>

      <Cartao titulo="Cliques em “Entrar em contato”" icone={MessageCircle}>
        <p>
          <span className="text-3xl font-extrabold tabular-nums">
            {numero(dados.cliquesTotal)}
          </span>{" "}
          <span className="text-sm text-muted-foreground">no total</span>
        </p>
        {dados.cliquesPorDia.length === 0 ? (
          <p className="text-sm text-muted-foreground">Nenhum clique ainda.</p>
        ) : (
          <ul className="grid gap-2">
            {dados.cliquesPorDia.map(({ dia, total }) => (
              <li
                key={dia}
                className="grid grid-cols-[6.5rem_1fr_auto] items-center gap-3 text-sm"
              >
                <span className="text-muted-foreground tabular-nums">
                  {rotuloDia(dia)}
                </span>
                <span className="h-2.5 overflow-hidden rounded-full bg-muted">
                  <span
                    className="block h-full rounded-full bg-whatsapp"
                    style={{ width: `${(total / maiorDia) * 100}%` }}
                  />
                </span>
                <span className="min-w-8 text-right font-semibold tabular-nums">
                  {numero(total)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </Cartao>

      <Sincronizacao sync={dados.ultimaSync} />
    </>
  );
}

function Sincronizacao({ sync }: { sync: UltimaSync | null }) {
  if (!sync) {
    return (
      <Cartao titulo="Última sincronização" icone={FileSpreadsheet}>
        <p className="text-sm text-muted-foreground">Nenhuma execução ainda.</p>
      </Cartao>
    );
  }

  const status = sync.erro
    ? { icone: CircleAlert, texto: "Falhou", classe: "text-destructive" }
    : sync.finalizadoEm
      ? { icone: CircleCheck, texto: "Concluída", classe: "text-whatsapp" }
      : {
          icone: Loader,
          texto: "Em andamento (ou interrompida)",
          classe: "text-muted-foreground",
        };
  const Icone = status.icone;

  return (
    <Cartao titulo="Última sincronização" icone={FileSpreadsheet}>
      <p
        className={cn(
          "flex items-center gap-1.5 text-sm font-semibold",
          status.classe,
        )}
      >
        <Icone className="size-4" aria-hidden />
        {status.texto} · {quando(sync.iniciadoEm)}
      </p>
      {sync.erro ? (
        <p className="rounded-xl bg-destructive/10 px-3 py-2 text-sm wrap-break-word text-destructive">
          {sync.erro}
        </p>
      ) : (
        sync.finalizadoEm && (
          <dl className="grid grid-cols-2 gap-x-3 gap-y-1 text-sm">
            <Item rotulo="Linhas no CSV" valor={sync.linhasCsv} />
            <Item rotulo="Inseridos" valor={sync.inseridos} />
            <Item rotulo="Atualizados" valor={sync.atualizados} />
            <Item rotulo="Removidos" valor={sync.removidos} />
          </dl>
        )
      )}
      {sync.motivoRemocaoPulada && (
        <p className="text-sm text-muted-foreground">
          Remoção pulada: {sync.motivoRemocaoPulada}
        </p>
      )}
    </Cartao>
  );
}

function Item({ rotulo, valor }: { rotulo: string; valor: number | null }) {
  return (
    <div className="flex justify-between gap-2">
      <dt className="text-muted-foreground">{rotulo}</dt>
      <dd className="font-semibold tabular-nums">
        {valor === null ? "—" : numero(valor)}
      </dd>
    </div>
  );
}

function Numero({
  icone: Icone,
  rotulo,
  valor,
  detalhe,
}: {
  icone: typeof UserPlus;
  rotulo: string;
  valor: number;
  detalhe: string;
}) {
  return (
    <div className="grid gap-1 rounded-2xl border bg-card p-4 shadow-sm shadow-foreground/3">
      <p className="flex items-center gap-1.5 text-xs font-semibold tracking-wide text-muted-foreground uppercase">
        <Icone className="size-3.5" aria-hidden />
        {rotulo}
      </p>
      <p className="text-3xl font-extrabold tabular-nums">{numero(valor)}</p>
      <p className="text-xs text-muted-foreground">{detalhe}</p>
    </div>
  );
}

function Cartao({
  titulo,
  icone: Icone,
  children,
}: {
  titulo: string;
  icone: typeof UserPlus;
  children: ReactNode;
}) {
  return (
    <section className="grid gap-3 rounded-2xl border bg-card p-4 shadow-sm shadow-foreground/3">
      <h2 className="flex items-center gap-2 text-base font-bold">
        <Icone className="size-4 text-primary" aria-hidden />
        {titulo}
      </h2>
      {children}
    </section>
  );
}
