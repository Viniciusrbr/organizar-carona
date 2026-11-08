import { describe, expect, it } from "vitest";
import {
  limparEvento,
  limparTexto,
  OPCOES_SENTRY,
} from "@/lib/sentry/privacidade";

describe("limparTexto", () => {
  it.each([
    "+5511987654321",
    "+55 51 9997-7568",
    "5511987654321",
    "(86)999310017",
    "71 98423-6301",
    "85.996.193.383",
    "(82) 9 9195-3730",
    "8393712632",
    "11987654321",
    "%2B5511987654321",
  ])("remove o telefone %s", (telefone) => {
    expect(limparTexto(`antes ${telefone} depois`)).toBe(
      "antes [telefone] depois",
    );
  });

  it("remove o telefone no começo, no fim e dentro de URL", () => {
    expect(limparTexto("+5511987654321")).toBe("[telefone]");
    expect(limparTexto("https://wa.me/5511987654321?text=oi")).toBe(
      "https://wa.me/[telefone]?text=oi",
    );
    expect(
      limparTexto("/rest/v1/profiles?select=id&telefone=eq.%2B5511987654321"),
    ).toBe("/rest/v1/profiles?select=id&telefone=eq.[telefone]");
  });

  it("remove vários telefones seguidos", () => {
    expect(limparTexto("(+5511987654321,+5521912345678)")).toBe(
      "([telefone],[telefone])",
    );
  });

  it("remove e-mails, inclusive codificados em URL", () => {
    expect(limparTexto("falhou para Maria.Silva+x@exemplo.com.br")).toBe(
      "falhou para [email]",
    );
    expect(limparTexto("?email=joao%40gmail.com")).toBe("?email=[email]");
  });

  it("não mexe em datas, horas, linhas de stack e números curtos", () => {
    const textos = [
      "19/11/2026 14:30:00",
      "2026-11-19 10:00:00+00",
      "2026-11-19T10:00:00.000Z",
      "chunk.js:1234567890",
      "HTTP 500 em 1234 ms",
      "registro 42",
      "550e8400-e29b-41d4-a716-446655440000",
    ];
    for (const t of textos) expect(limparTexto(t)).toBe(t);
  });
});

describe("limparEvento", () => {
  it("limpa mensagens, exceções, breadcrumbs e a requisição", () => {
    const evento = {
      event_id: "1234567890abcdef1234567890abcdef",
      message: "falhou para +5511987654321",
      logentry: { message: "x %s", params: ["a@b.com"] },
      exception: {
        values: [
          {
            type: "Error",
            value:
              'duplicate key value violates unique constraint "profiles_telefone_key" Key (telefone)=(+5511987654321)',
          },
        ],
      },
      breadcrumbs: [
        {
          category: "fetch",
          message: "contato maria@exemplo.com",
          data: {
            url: "https://x.supabase.co/rest/v1/profiles?telefone=eq.%2B5511987654321",
            status_code: 200,
          },
        },
        {
          category: "console",
          data: { arguments: ["Erro", { telefone: "(82) 9 9195-3730" }] },
        },
      ],
      request: {
        url: "https://app/participantes?tel=11987654321",
        query_string: "tel=11987654321",
        data: { nome: "Maria", telefone: "11987654321" },
        cookies: { sb: "x" },
      },
      user: { ip_address: "1.2.3.4" },
    };

    const limpo = limparEvento(evento);

    expect(limpo.event_id).toBe("1234567890abcdef1234567890abcdef");
    expect(limpo.message).toBe("falhou para [telefone]");
    expect(limpo.logentry.params).toEqual(["[email]"]);
    expect(limpo.exception.values[0].value).toContain(
      "(telefone)=([telefone])",
    );
    expect(limpo.breadcrumbs[0].message).toBe("contato [email]");
    expect(limpo.breadcrumbs[0].data?.url).toBe(
      "https://x.supabase.co/rest/v1/profiles?telefone=eq.[telefone]",
    );
    expect(limpo.breadcrumbs[0].data?.status_code).toBe(200);
    expect(limpo.breadcrumbs[1].data).toEqual({
      arguments: ["Erro", { telefone: "[telefone]" }],
    });
    expect(limpo.request.url).toBe("https://app/participantes?tel=[telefone]");
    expect(limpo.request.query_string).toBe("tel=[telefone]");
    expect(limpo.request).not.toHaveProperty("data");
    expect(limpo.request).not.toHaveProperty("cookies");
    expect(limpo).not.toHaveProperty("user");
  });

  it("limpa descrições e dados de spans das transações", () => {
    const transacao = {
      type: "transaction",
      transaction: "POST /cadastro",
      spans: [
        {
          description:
            "GET https://x.supabase.co/rest/v1/profiles?telefone=eq.%2B5511987654321",
          data: { "url.full": "https://x/?email=a%40b.com" },
        },
      ],
      contexts: {
        trace: { trace_id: "12345678901234567890abcdefabcdef", data: {} },
      },
    };
    const limpo = limparEvento(transacao);
    expect(limpo.spans[0].description).toBe(
      "GET https://x.supabase.co/rest/v1/profiles?telefone=eq.[telefone]",
    );
    expect(limpo.spans[0].data["url.full"]).toBe("https://x/?email=[email]");
    expect(limpo.contexts.trace.trace_id).toBe(
      "12345678901234567890abcdefabcdef",
    );
  });
});

describe("OPCOES_SENTRY", () => {
  it("fica desligado fora de produção e com coleta mínima", () => {
    expect(OPCOES_SENTRY.enabled).toBe(false); // vitest roda com NODE_ENV=test
    expect(OPCOES_SENTRY.tracesSampleRate).toBe(0.1);
    expect(OPCOES_SENTRY.dataCollection).toMatchObject({
      userInfo: false,
      cookies: false,
      httpBodies: [],
      urlQueryParams: false,
      stackFrameVariables: false,
    });
  });
});

describe("mensagem da rota /api/sentry-teste", () => {
  it("chega ao Sentry sem telefones nem e-mail", () => {
    expect(
      limparTexto(
        "teste de privacidade +5591987654321 fulano@exemplo.com (91) 98765-4321",
      ),
    ).toBe("teste de privacidade [telefone] [email] [telefone]");
  });
});
