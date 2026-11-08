import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { cliqueContatoSchema, origemDestino } from "@/lib/contatos/clique";

const insert = vi.fn();
const getClaims = vi.fn();

vi.mock("@/lib/supabase/server", () => ({
  createClient: async () => ({
    auth: { getClaims },
    from: (tabela: string) => ({
      insert: (linha: unknown) => insert(tabela, linha),
    }),
  }),
}));
vi.mock("@/lib/relatar-erro", () => ({ relatarErro: vi.fn() }));

const { POST } = await import("@/app/api/contatos-cliques/route");

function requisicao(corpo: unknown, origin = "https://caronas.app") {
  return new NextRequest("https://caronas.app/api/contatos-cliques", {
    method: "POST",
    headers: { "content-type": "application/json", origin },
    body: typeof corpo === "string" ? corpo : JSON.stringify(corpo),
  });
}

describe("cliqueContatoSchema", () => {
  it("aceita só origem e aba conhecidas, sem campos extras", () => {
    expect(
      cliqueContatoSchema.safeParse({ origem: "app", aba: "proximos" }).success,
    ).toBe(true);
    expect(
      cliqueContatoSchema.safeParse({ origem: "x", aba: "proximos" }).success,
    ).toBe(false);
    expect(
      cliqueContatoSchema.safeParse({
        origem: "planilha",
        aba: "participantes",
        telefone: "+5511987654321",
      }).success,
    ).toBe(false);
  });

  it("origemDestino trata tudo que não é planilha como app", () => {
    expect(origemDestino("planilha")).toBe("planilha");
    expect(origemDestino("app")).toBe("app");
    expect(origemDestino(null)).toBe("app");
  });
});

describe("POST /api/contatos-cliques", () => {
  beforeEach(() => {
    insert.mockReset().mockResolvedValue({ error: null });
    getClaims
      .mockReset()
      .mockResolvedValue({ data: { claims: { sub: "u1" } } });
  });

  it("grava só origem e aba (o user_id vem do banco)", async () => {
    const res = await POST(requisicao({ origem: "planilha", aba: "proximos" }));
    expect(res.status).toBe(204);
    expect(insert).toHaveBeenCalledWith("contatos_cliques", {
      origem_destino: "planilha",
      aba: "proximos",
    });
  });

  it("recusa chamada de outro site", async () => {
    const res = await POST(
      requisicao({ origem: "app", aba: "proximos" }, "https://malicioso.com"),
    );
    expect(res.status).toBe(403);
    expect(insert).not.toHaveBeenCalled();
  });

  it("recusa corpo inválido", async () => {
    expect((await POST(requisicao("não é json"))).status).toBe(400);
    expect((await POST(requisicao({ origem: "app" }))).status).toBe(400);
    expect(insert).not.toHaveBeenCalled();
  });

  it("recusa sem sessão", async () => {
    getClaims.mockResolvedValue({ data: null });
    const res = await POST(requisicao({ origem: "app", aba: "participantes" }));
    expect(res.status).toBe(401);
    expect(insert).not.toHaveBeenCalled();
  });

  it("devolve 500 se o banco recusar", async () => {
    insert.mockResolvedValue({ error: { message: "rls", code: "42501" } });
    const res = await POST(requisicao({ origem: "app", aba: "participantes" }));
    expect(res.status).toBe(500);
  });
});
