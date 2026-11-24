import { describe, expect, it } from "vitest";
import { POST } from "@/app/api/contatos-cliques/route";
import { POST as POST_SYNC } from "@/app/api/sync-planilha/route";
import { cliqueContatoSchema, origemDestino } from "@/lib/contatos/clique";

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

describe("APIs desligadas (app encerrado)", () => {
  it("POST /api/contatos-cliques devolve 410", () => {
    expect(POST().status).toBe(410);
  });

  it("POST /api/sync-planilha devolve 410", () => {
    expect(POST_SYNC().status).toBe(410);
  });
});
