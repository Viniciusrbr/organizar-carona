"use client";

import { cn } from "cn";
import {
  ChevronDown,
  NotebookPen,
  PlaneLanding,
  PlaneTakeoff,
  TriangleAlert,
  Users,
} from "lucide-react";
import {
  type ComponentProps,
  type ReactNode,
  useActionState,
  useState,
} from "react";
import { Mensagem } from "@/components/auth/mensagem";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { JANELA_EVENTO } from "@/lib/planilha/normalizar";
import type { EstadoViagem } from "@/lib/viagem/actions";
import {
  type CampoSecao,
  NOMES_LOCAL,
  NOMES_MEIO,
  nomeCampo,
  type Secao,
  type ValoresSecao,
  type ValoresViagem,
} from "@/lib/viagem/campos";
import { OPCOES_STATUS, PESSOAS_MAX, PESSOAS_MIN } from "@/lib/viagem/status";

const AVISO_REVISAO =
  "Confira este campo, parece ter um erro de digitação na planilha";

const TEXTOS: Record<
  Secao,
  {
    titulo: string;
    descricao: string;
    local: string;
    status: string;
    statusAjuda: string;
    tom: string;
  }
> = {
  chegada: {
    titulo: "Chegada",
    descricao: "Como e quando você chega para o congresso.",
    local: "Onde você chega",
    status: "Sua carona na ida",
    statusAjuda: "Do lugar onde você chega até a Mariápolis.",
    tom: "bg-chegada-suave text-chegada",
  },
  partida: {
    titulo: "Partida",
    descricao: "Como e quando você vai embora depois do congresso.",
    local: "De onde você parte",
    status: "Sua carona na volta",
    statusAjuda: "Da Mariápolis até o lugar de onde você parte.",
    tom: "bg-partida-suave text-partida",
  },
};

/** 1 → "Só eu"; 2 → "2 pessoas". */
const OPCOES_PESSOAS: Record<string, string> = Object.fromEntries(
  Array.from({ length: PESSOAS_MAX - PESSOAS_MIN + 1 }, (_, i) => {
    const n = PESSOAS_MIN + i;
    return [String(n), n === 1 ? "Só eu" : `${n} pessoas`];
  }),
);

const CLASSE_CAMPO = "h-11 text-base md:text-base";

type Props = {
  acao: (anterior: EstadoViagem, formData: FormData) => Promise<EstadoViagem>;
  valoresIniciais: ValoresViagem;
  /** Nomes de campos (ex.: "chegada_data") a destacar para revisão. */
  destaques?: readonly string[];
  textoBotao: string;
  textoEnviando: string;
  /** Inputs ocultos extras (ex.: registro_id). */
  children?: ReactNode;
};

export function ViagemForm({
  acao,
  valoresIniciais,
  destaques = [],
  textoBotao,
  textoEnviando,
  children,
}: Props) {
  const [estado, enviar, enviando] = useActionState(acao, {});
  // Controlado: o React reseta forms não controlados depois de cada envio.
  const [valores, setValores] = useState(valoresIniciais);

  const alterarSecao = (secao: Secao) => (campo: CampoSecao, valor: string) =>
    setValores((v) => ({ ...v, [secao]: { ...v[secao], [campo]: valor } }));

  return (
    <form action={enviar} className="grid gap-6" noValidate>
      {children}

      {(["chegada", "partida"] as const).map((secao) => (
        <SecaoViagem
          key={secao}
          secao={secao}
          valores={valores[secao]}
          alterar={alterarSecao(secao)}
          erros={estado.campos ?? {}}
          destaques={destaques}
        />
      ))}

      <div className="grid gap-3 rounded-2xl border bg-card p-4 shadow-sm sm:p-5">
        <p className="flex items-center gap-3 font-heading text-lg font-bold">
          <span
            className="flex size-10 items-center justify-center rounded-xl bg-muted text-muted-foreground"
            aria-hidden
          >
            <Users className="size-5" />
          </span>
          Seu grupo
        </p>
        <CampoSelect
          name="pessoas_no_grupo"
          label="Quantas pessoas viajam com você, contando com você?"
          value={valores.pessoas_no_grupo}
          onChange={(v) => setValores((x) => ({ ...x, pessoas_no_grupo: v }))}
          opcoes={OPCOES_PESSOAS}
          erro={estado.campos?.pessoas_no_grupo}
          ajuda="Assim quem for dividir a carona sabe quantos lugares vocês ocupam."
          comVazio={false}
        />
      </div>

      <Destaque ativo={destaques.includes("observacoes")}>
        <div className="grid gap-2 rounded-2xl border bg-card p-4 shadow-sm sm:p-5">
          <Label
            htmlFor="campo-observacoes"
            className="flex items-center gap-3 font-heading text-lg font-bold"
          >
            <span
              className="flex size-10 items-center justify-center rounded-xl bg-muted text-muted-foreground"
              aria-hidden
            >
              <NotebookPen className="size-5" />
            </span>
            Observações
          </Label>
          <textarea
            id="campo-observacoes"
            name="observacoes"
            rows={4}
            maxLength={1000}
            value={valores.observacoes}
            onChange={(e) =>
              setValores((v) => ({ ...v, observacoes: e.target.value }))
            }
            aria-describedby="campo-observacoes-ajuda"
            aria-invalid={estado.campos?.observacoes ? true : undefined}
            className="w-full min-w-0 rounded-xl border border-input bg-card px-3 py-2 text-base outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 dark:bg-input/30"
          />
          <p
            id="campo-observacoes-ajuda"
            className="text-sm text-muted-foreground"
          >
            Precisa de algum suporte? Algo que quem vai dividir a carona deve
            saber?
          </p>
          <Erro mensagem={estado.campos?.observacoes} />
        </div>
      </Destaque>

      <div className="grid gap-3">
        <Mensagem erro={estado.erro} sucesso={estado.sucesso} />
        <Button
          type="submit"
          size="lg"
          className="h-13 text-base"
          disabled={enviando}
        >
          {enviando ? textoEnviando : textoBotao}
        </Button>
      </div>
    </form>
  );
}

function SecaoViagem({
  secao,
  valores,
  alterar,
  erros,
  destaques,
}: {
  secao: Secao;
  valores: ValoresSecao;
  alterar: (campo: CampoSecao, valor: string) => void;
  erros: Record<string, string>;
  destaques: readonly string[];
}) {
  const textos = TEXTOS[secao];
  const nome = (campo: CampoSecao) => nomeCampo(secao, campo);
  const destacado = (...campos: CampoSecao[]) =>
    campos.some((c) => destaques.includes(nome(c)));
  const erro = (campo: CampoSecao) => erros[nome(campo)];

  const Icone = secao === "chegada" ? PlaneLanding : PlaneTakeoff;

  return (
    <fieldset className="rounded-2xl border bg-card p-4 shadow-sm sm:p-5">
      <legend className="float-left mb-4 flex w-full items-center gap-3">
        <span
          className={cn(
            "flex size-10 shrink-0 items-center justify-center rounded-xl",
            textos.tom,
          )}
          aria-hidden
        >
          <Icone className="size-5" />
        </span>
        <span className="grid">
          <span className="font-heading text-lg leading-tight font-bold">
            {textos.titulo}
          </span>
          <span className="text-sm text-muted-foreground">
            {textos.descricao}
          </span>
        </span>
      </legend>
      <div className="clear-both grid gap-4">
        <Destaque ativo={destacado("meio")}>
          <CampoSelect
            name={nome("meio")}
            label="Meio de transporte"
            value={valores.meio}
            onChange={(v) => alterar("meio", v)}
            opcoes={NOMES_MEIO}
            erro={erro("meio")}
          />
        </Destaque>

        <Destaque ativo={destacado("codigo", "local")}>
          <div className="grid gap-4">
            <CampoSelect
              name={nome("codigo")}
              label={textos.local}
              value={valores.codigo}
              onChange={(v) => alterar("codigo", v)}
              opcoes={NOMES_LOCAL}
              erro={erro("codigo")}
            />
            {valores.codigo === "OUTRO" && (
              <CampoTexto
                name={nome("local")}
                label="Qual lugar?"
                placeholder="Ex.: Rodoviária da Barra Funda"
                maxLength={200}
                value={valores.local}
                onChange={(v) => alterar("local", v)}
                erro={erro("local")}
              />
            )}
          </div>
        </Destaque>

        <Destaque ativo={destacado("data", "hora")}>
          <div className="grid gap-2">
            <div className="grid grid-cols-2 gap-3">
              <CampoTexto
                name={nome("data")}
                label="Data"
                type="date"
                min={JANELA_EVENTO.inicio}
                max={JANELA_EVENTO.fim}
                value={valores.data}
                onChange={(v) => alterar("data", v)}
                erro={erro("data")}
              />
              <CampoTexto
                name={nome("hora")}
                label="Horário"
                type="time"
                value={valores.hora}
                onChange={(v) => alterar("hora", v)}
                erro={erro("hora")}
              />
            </div>
            <p className="text-sm text-muted-foreground">
              Horário de Brasília (São Paulo), mesmo que você venha de outro
              fuso.
            </p>
          </div>
        </Destaque>

        {valores.meio === "aviao" && (
          <Destaque ativo={destacado("voo")}>
            <CampoTexto
              name={nome("voo")}
              label="Companhia e nº do voo"
              placeholder="Ex.: LATAM LA3301"
              autoCapitalize="characters"
              maxLength={60}
              value={valores.voo}
              onChange={(v) => alterar("voo", v)}
              erro={erro("voo")}
              ajuda="Opcional, mas ajuda a combinar com quem está no mesmo voo."
            />
          </Destaque>
        )}

        <CampoSelect
          name={nome("status")}
          label={textos.status}
          value={valores.status}
          onChange={(v) => alterar("status", v)}
          opcoes={OPCOES_STATUS}
          erro={erro("status")}
          ajuda={textos.statusAjuda}
          comVazio={false}
        />
      </div>
    </fieldset>
  );
}

/** Moldura âmbar com o aviso de revisão para campos vindos da planilha. */
function Destaque({
  ativo,
  children,
}: {
  ativo: boolean;
  children: ReactNode;
}) {
  if (!ativo) return children;
  return (
    <div className="grid gap-3 rounded-xl border border-amber-400 bg-amber-50 p-3 dark:border-amber-500/60 dark:bg-amber-950/30">
      <p className="flex items-start gap-2 text-sm font-medium text-amber-900 dark:text-amber-200">
        <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
        {AVISO_REVISAO}
      </p>
      {children}
    </div>
  );
}

function Erro({ id, mensagem }: { id?: string; mensagem?: string }) {
  if (!mensagem) return null;
  return (
    <p id={id} className="text-sm font-medium text-destructive">
      {mensagem}
    </p>
  );
}

function CampoTexto({
  name,
  label,
  erro,
  ajuda,
  onChange,
  ...props
}: Omit<ComponentProps<"input">, "id" | "onChange"> & {
  name: string;
  label: string;
  erro?: string;
  ajuda?: ReactNode;
  onChange: (valor: string) => void;
}) {
  const id = `campo-${name}`;
  const idAjuda = ajuda ? `${id}-ajuda` : undefined;
  const idErro = erro ? `${id}-erro` : undefined;
  return (
    <div className="grid min-w-0 gap-2">
      <Label htmlFor={id}>{label}</Label>
      <Input
        id={id}
        name={name}
        onChange={(e) => onChange(e.target.value)}
        aria-invalid={erro ? true : undefined}
        aria-describedby={
          [idAjuda, idErro].filter(Boolean).join(" ") || undefined
        }
        className={CLASSE_CAMPO}
        {...props}
      />
      {ajuda && (
        <p id={idAjuda} className="text-sm text-muted-foreground">
          {ajuda}
        </p>
      )}
      <Erro id={idErro} mensagem={erro} />
    </div>
  );
}

function CampoSelect({
  name,
  label,
  value,
  onChange,
  opcoes,
  erro,
  ajuda,
  comVazio = true,
}: {
  name: string;
  label: string;
  value: string;
  onChange: (valor: string) => void;
  opcoes: Record<string, string>;
  erro?: string;
  ajuda?: string;
  /** Opção "Escolha…" para quando ainda não há valor. */
  comVazio?: boolean;
}) {
  const id = `campo-${name}`;
  const idAjuda = ajuda ? `${id}-ajuda` : undefined;
  const idErro = erro ? `${id}-erro` : undefined;
  return (
    <div className="grid gap-2">
      <Label htmlFor={id}>{label}</Label>
      <div className="relative">
        {/* select nativo: no celular abre o seletor do sistema */}
        <select
          id={id}
          name={name}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          aria-invalid={erro ? true : undefined}
          aria-describedby={
            [idAjuda, idErro].filter(Boolean).join(" ") || undefined
          }
          className={cn(
            CLASSE_CAMPO,
            "w-full min-w-0 appearance-none rounded-xl border border-input bg-card pr-9 pl-3 outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 dark:bg-input/30",
            value === "" && "text-muted-foreground",
          )}
        >
          {comVazio && (
            <option value="" disabled>
              Escolha…
            </option>
          )}
          {Object.entries(opcoes).map(([codigo, nome]) => (
            <option key={codigo} value={codigo} className="text-foreground">
              {nome}
            </option>
          ))}
        </select>
        <ChevronDown
          className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-muted-foreground"
          aria-hidden
        />
      </div>
      {ajuda && (
        <p id={idAjuda} className="text-sm text-muted-foreground">
          {ajuda}
        </p>
      )}
      <Erro id={idErro} mensagem={erro} />
    </div>
  );
}
