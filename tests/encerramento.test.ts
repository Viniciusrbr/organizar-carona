import { NextRequest } from "next/server";
import { describe, expect, it, vi } from "vitest";

// O proxy não pode criar cliente Supabase (as variáveis vão ser removidas).
vi.mock("@supabase/ssr", () => {
  throw new Error("o proxy não deve importar @supabase/ssr");
});

const { proxy } = await import("@/proxy");

const BASE = "https://caronas.app";

function requisicao(
  caminho: string,
  init?: { method?: string; cookie?: string },
) {
  return new NextRequest(`${BASE}${caminho}`, {
    method: init?.method ?? "GET",
    headers: init?.cookie ? { cookie: init.cookie } : undefined,
  });
}

describe("proxy (app encerrado)", () => {
  it.each([
    "/",
    "/opengraph-image",
    "/robots.txt",
    "/manifest.webmanifest",
    "/icones/192",
    "/apple-icon",
    "/favicon.ico",
  ])("deixa passar %s", (caminho) => {
    const res = proxy(requisicao(caminho));
    expect(res.status).toBe(200);
    expect(res.headers.get("location")).toBeNull();
  });

  it.each([
    "/cadastro",
    "/login?next=/proximos",
    "/minha-viagem",
    "/proximos?todos=1",
    "/participantes",
    "/boas-vindas",
    "/admin",
    "/recuperar-senha",
    "/redefinir-senha",
    "/auth/confirm?token_hash=abc&type=recovery",
    "/qualquer/coisa",
  ])("redireciona %s para / (307, sem query)", (caminho) => {
    const res = proxy(requisicao(caminho));
    expect(res.status).toBe(307);
    expect(res.headers.get("location")).toBe(`${BASE}/`);
  });

  it.each([
    ["GET", "/api/health"],
    ["POST", "/api/sync-planilha"],
    ["POST", "/api/contatos-cliques"],
    ["GET", "/api/outra"],
  ])("%s %s devolve 410", async (method, caminho) => {
    const res = proxy(requisicao(caminho, { method }));
    expect(res.status).toBe(410);
    expect(await res.json()).toEqual({
      erro: "O app de caronas foi encerrado.",
    });
  });

  it("apaga cookies de sessão do Supabase e mantém os outros", () => {
    const res = proxy(
      requisicao("/", { cookie: "sb-abc-auth-token=xyz; outro=1" }),
    );
    const apagados = res.cookies.getAll().map((c) => c.name);
    expect(apagados).toEqual(["sb-abc-auth-token"]);
    expect(res.cookies.get("sb-abc-auth-token")?.value).toBe("");
  });
});
