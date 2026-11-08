/**
 * Privacidade dos eventos enviados ao Sentry. O app lida com nome, telefone e
 * e-mail; nada disso deve sair daqui. Usado por cliente, servidor e edge, por
 * isso não pode importar nada específico de Node ou do navegador.
 *
 * Sem lookbehind nas regex: Safari < 16.4 não suporta e o bundle quebraria.
 */

const EMAIL = /[\w.+-]+(?:@|%40)[\w-]+(?:\.[\w-]+)+/gi;

/**
 * Telefone BR em qualquer formato: +55 opcional (ou %2B55 em URL), DDD com ou
 * sem parênteses e 8-9 dígitos com espaços, pontos ou traços entre eles.
 * Pega "+5511987654321", "(82) 9 9195-3730", "85.996.193.383", "8393712632".
 * O grupo 1 é o caractere anterior (preservado na troca); ":" antes/depois
 * evita apagar horas e "arquivo.js:123".
 */
const TELEFONE =
  /(^|[^\w:])((?:(?:\+|%2B)?\s?55[\s.-]?)?\(?[1-9]\d\)?[\s.-]?(?:\d[\s.-]?){7,8}\d)(?![\d:])/gi;

export function limparTexto(texto: string): string {
  return texto.replace(EMAIL, "[email]").replace(TELEFONE, "$1[telefone]");
}

const PROFUNDIDADE_MAXIMA = 8;

/** Limpa strings dentro de objetos/arrays (dados de breadcrumbs e spans). */
export function limparValor(valor: unknown, profundidade = 0): unknown {
  if (typeof valor === "string") return limparTexto(valor);
  if (valor === null || typeof valor !== "object") return valor;
  if (profundidade >= PROFUNDIDADE_MAXIMA) return "[removido]";
  if (Array.isArray(valor)) {
    return valor.map((v) => limparValor(v, profundidade + 1));
  }
  return Object.fromEntries(
    Object.entries(valor).map(([k, v]) => [
      k,
      limparValor(v, profundidade + 1),
    ]),
  );
}

type Dados = Record<string, unknown>;

/** Só os campos de evento que podem carregar texto do usuário. */
type EventoSentry = {
  message?: string;
  logentry?: { message?: string; params?: unknown[] };
  exception?: { values?: { value?: string }[] };
  breadcrumbs?: { message?: string; data?: Dados }[];
  request?: {
    url?: string;
    query_string?: unknown;
    data?: unknown;
    cookies?: unknown;
  };
  user?: unknown;
  extra?: Dados;
  transaction?: string;
  spans?: { description?: string; data?: Dados }[];
  contexts?: { trace?: { data?: Dados } };
};

/**
 * Remove telefones e e-mails de mensagens, exceções, breadcrumbs, URL e spans,
 * e descarta corpo da requisição, cookies e usuário. Altera e devolve o
 * próprio evento. Não mexe em ids (event_id, trace_id), que podem ter
 * sequências de dígitos.
 */
export function limparEvento<E>(evento: E): E {
  const e = evento as EventoSentry;

  if (e.message) e.message = limparTexto(e.message);
  if (e.logentry) {
    if (e.logentry.message)
      e.logentry.message = limparTexto(e.logentry.message);
    if (e.logentry.params) {
      e.logentry.params = limparValor(e.logentry.params) as unknown[];
    }
  }
  for (const ex of e.exception?.values ?? []) {
    if (ex.value) ex.value = limparTexto(ex.value);
  }
  for (const b of e.breadcrumbs ?? []) {
    if (b.message) b.message = limparTexto(b.message);
    if (b.data) b.data = limparValor(b.data) as Dados;
  }

  if (e.request) {
    delete e.request.data;
    delete e.request.cookies;
    if (e.request.url) e.request.url = limparTexto(e.request.url);
    if (e.request.query_string !== undefined) {
      e.request.query_string = limparValor(e.request.query_string);
    }
  }
  delete e.user;
  if (e.extra) e.extra = limparValor(e.extra) as Dados;

  if (e.transaction) e.transaction = limparTexto(e.transaction);
  for (const s of e.spans ?? []) {
    if (s.description) s.description = limparTexto(s.description);
    if (s.data) s.data = limparValor(s.data) as Dados;
  }
  if (e.contexts?.trace?.data) {
    e.contexts.trace.data = limparValor(e.contexts.trace.data) as Dados;
  }

  return evento;
}

/**
 * Coleta mínima. No SDK v11, `sendDefaultPii` deixou de existir e foi trocado
 * por `dataCollection`, que, sem configuração, coleta TUDO (cookies, corpo,
 * IP). Aqui tudo que pode ter dado pessoal fica desligado.
 */
const COLETA_DE_DADOS = {
  userInfo: false, // sem IP nem user.* automáticos
  cookies: false,
  httpHeaders: {
    // nada de referer (pode ter ?code= / ?next=) nem headers de IP
    request: { allow: ["user-agent", "content-type", "accept", "next-action"] },
    response: false,
  },
  httpBodies: [], // sem corpo de requisição/resposta (inclui server actions)
  urlQueryParams: false,
  databaseQueryData: false,
  stackFrameVariables: false, // variáveis locais teriam nome/telefone
  queues: false,
  graphQL: { document: false, variables: false },
  genAI: { inputs: false, outputs: false },
  mcp: { inputs: false, outputs: false },
};

/** Opções comuns de `Sentry.init` para cliente, servidor e edge. */
export const OPCOES_SENTRY = {
  dsn: process.env.NEXT_PUBLIC_SENTRY_DSN,
  // desligado em desenvolvimento (e nos testes)
  enabled: process.env.NODE_ENV === "production",
  // "production" ou "preview" na Vercel; separa os alertas de produção
  environment: process.env.NEXT_PUBLIC_VERCEL_ENV ?? "production",
  tracesSampleRate: 0.1,
  dataCollection: COLETA_DE_DADOS,
  beforeSend: limparEvento,
  beforeSendTransaction: limparEvento,
};
