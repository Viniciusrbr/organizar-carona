"use client";

import {
  ChevronDown,
  Eye,
  EyeOff,
  PlaneLanding,
  PlaneTakeoff,
  Search,
} from "lucide-react";
import { useState } from "react";
import {
  type ItemCard,
  ParticipanteCard,
} from "@/components/participante-card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { CliqueContato } from "@/lib/contatos/clique";
import type { CodigoLocal } from "@/lib/planilha/normalizar";
import { chave } from "@/lib/texto";
import { NOMES_LOCAL, type Secao } from "@/lib/viagem/campos";
import {
  caronaResolvidaEmTudo,
  type StatusCarona,
  selosIdaVolta,
} from "@/lib/viagem/status";

export type Trecho = {
  codigo: CodigoLocal | null;
  /** yyyy-MM-dd em São Paulo ("" se sem data). */
  data: string;
  /** "GRU · 19/11 às 13:10 · Avião LA3301" */
  texto: string;
};

export type Participante = {
  id: string;
  nome: string | null;
  chaveNome: string;
  planilha: boolean;
  precisaRevisao: boolean;
  chegada: Trecho | null;
  partida: Trecho | null;
  observacoes: string | null;
  /** Status da carona na ida (chegada) e na volta (partida). */
  statusIda: StatusCarona;
  statusVolta: StatusCarona;
  /** Pessoas no grupo, contando com o participante. */
  pessoas: number;
  contato: string | null;
  /** Só para origem planilha (botão "Este sou eu"). */
  registroId: number | null;
  /** Origem do destino, para contatos_cliques. */
  origem: CliqueContato["origem"];
};

const CLASSE_SELECT =
  "h-11 w-full min-w-0 appearance-none rounded-xl border border-input bg-card pr-9 pl-3 text-base outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 dark:bg-input/30";

export function ListaParticipantes({
  participantes,
}: {
  participantes: Participante[];
}) {
  const [busca, setBusca] = useState("");
  const [local, setLocal] = useState("");
  const [dia, setDia] = useState("");
  const [mostrarTodos, setMostrarTodos] = useState(false);

  const dias = [
    ...new Set(
      participantes.map((p) => p.chegada?.data).filter((d): d is string => !!d),
    ),
  ].sort();

  const termo = chave(busca);
  const filtrados = participantes.filter(
    (p) =>
      (!termo || p.chaveNome.includes(termo)) &&
      (!local || p.chegada?.codigo === local || p.partida?.codigo === local) &&
      (!dia || p.chegada?.data === dia),
  );
  const temFiltro = Boolean(busca || local || dia);

  // Trechos que importam com os filtros atuais: o local filtra chegada ou
  // partida; o dia é só da chegada. Sem filtro, ida e volta.
  const statusRelevantes = (p: Participante): StatusCarona[] =>
    (["chegada", "partida"] as const satisfies readonly Secao[])
      .filter(
        (s) =>
          (!local || p[s]?.codigo === local) &&
          (!dia || (s === "chegada" && p.chegada?.data === dia)),
      )
      .map((s) => (s === "chegada" ? p.statusIda : p.statusVolta));
  // escondido por padrão: já combinou ou vai por conta própria em tudo
  const resolveu = (p: Participante) =>
    caronaResolvidaEmTudo(statusRelevantes(p));
  const resolvidos = filtrados.filter(resolveu).length;
  const visiveis = mostrarTodos
    ? filtrados
    : filtrados.filter((p) => !resolveu(p));

  return (
    <div className="grid gap-4">
      <div className="grid gap-3">
        <div className="relative">
          <Label htmlFor="busca" className="sr-only">
            Buscar por nome
          </Label>
          <Search
            className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden
          />
          <Input
            id="busca"
            type="search"
            placeholder="Buscar por nome"
            autoComplete="off"
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            className="h-12 rounded-2xl pl-10 text-base shadow-sm md:text-base"
          />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Filtro
            id="filtro-local"
            rotulo="Local"
            valor={local}
            onChange={setLocal}
            todos="Todos os locais"
            opcoes={Object.entries(NOMES_LOCAL).map(([codigo, nome]) => [
              codigo,
              nome,
            ])}
          />
          <Filtro
            id="filtro-dia"
            rotulo="Dia de chegada"
            valor={dia}
            onChange={setDia}
            todos="Todos os dias"
            opcoes={dias.map((d) => {
              const [, mes, dd] = d.split("-");
              return [d, `${dd}/${mes}`];
            })}
          />
        </div>
        <div className="flex min-h-8 items-center justify-between gap-2 text-sm text-muted-foreground">
          <p aria-live="polite" className="font-medium tabular-nums">
            {visiveis.length === 1
              ? "1 participante"
              : `${visiveis.length} participantes`}
          </p>
          {temFiltro && (
            <Button
              type="button"
              variant="ghost"
              onClick={() => {
                setBusca("");
                setLocal("");
                setDia("");
              }}
            >
              Limpar filtros
            </Button>
          )}
        </div>
        {resolvidos > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-sm text-muted-foreground">
            <p>
              {mostrarTodos
                ? "Mostrando também quem já resolveu a carona."
                : resolvidos === 1
                  ? "1 pessoa já resolveu a carona e está escondida."
                  : `${resolvidos} pessoas já resolveram a carona e estão escondidas.`}
            </p>
            <BotaoMostrarTodos
              ativo={mostrarTodos}
              alternar={() => setMostrarTodos((v) => !v)}
            />
          </div>
        )}
      </div>

      {visiveis.length === 0 ? (
        <p className="rounded-3xl border border-dashed bg-card/60 px-5 py-8 text-center text-sm text-muted-foreground">
          {filtrados.length > 0
            ? "Todo mundo aqui já combinou a carona ou vai por conta própria. Toque em “Mostrar todos” para ver."
            : temFiltro
              ? "Ninguém encontrado com esses filtros."
              : "Ainda não há outros participantes. Volte mais tarde, a lista atualiza sozinha."}
        </p>
      ) : (
        <ul className="grid gap-4">
          {visiveis.map((p) => {
            const itens: ItemCard[] = [];
            if (p.chegada) {
              itens.push({
                icone: PlaneLanding,
                rotulo: "Chegada",
                texto: p.chegada.texto,
                tom: "chegada",
              });
            }
            if (p.partida) {
              itens.push({
                icone: PlaneTakeoff,
                rotulo: "Partida",
                texto: p.partida.texto,
                tom: "partida",
              });
            }
            return (
              <li key={p.id}>
                <ParticipanteCard
                  nome={p.nome}
                  planilha={p.planilha}
                  precisaRevisao={p.precisaRevisao}
                  itens={itens}
                  observacoes={p.observacoes}
                  carona={{
                    selos: selosIdaVolta(p.statusIda, p.statusVolta),
                    pessoas: p.pessoas,
                  }}
                  contato={p.contato}
                  registroId={p.registroId}
                  clique={{ origem: p.origem, aba: "participantes" }}
                />
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

function BotaoMostrarTodos({
  ativo,
  alternar,
}: {
  ativo: boolean;
  alternar: () => void;
}) {
  const Icone = ativo ? EyeOff : Eye;
  return (
    <Button
      type="button"
      variant="ghost"
      onClick={alternar}
      className="-mx-2 h-11 gap-1.5 px-2 font-semibold text-primary hover:bg-primary/10 hover:text-primary"
    >
      <Icone className="size-4" aria-hidden />
      {ativo ? "Esconder quem já resolveu" : "Mostrar todos"}
    </Button>
  );
}

function Filtro({
  id,
  rotulo,
  valor,
  onChange,
  todos,
  opcoes,
}: {
  id: string;
  rotulo: string;
  valor: string;
  onChange: (v: string) => void;
  todos: string;
  opcoes: [string, string][];
}) {
  return (
    <div className="grid min-w-0 gap-1.5">
      <Label
        htmlFor={id}
        className="text-xs font-semibold tracking-wide text-muted-foreground uppercase"
      >
        {rotulo}
      </Label>
      <div className="relative">
        <select
          id={id}
          value={valor}
          onChange={(e) => onChange(e.target.value)}
          className={CLASSE_SELECT}
        >
          <option value="">{todos}</option>
          {opcoes.map(([v, nome]) => (
            <option key={v} value={v}>
              {nome}
            </option>
          ))}
        </select>
        <ChevronDown
          className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-muted-foreground"
          aria-hidden
        />
      </div>
    </div>
  );
}
