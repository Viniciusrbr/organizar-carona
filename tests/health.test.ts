import { describe, expect, it } from "vitest";
import { GET } from "@/app/api/health/route";

describe("GET /api/health (app encerrado)", () => {
  it("devolve 410 sem consultar o banco", async () => {
    const res = GET();
    expect(res.status).toBe(410);
    expect(res.headers.get("cache-control")).toContain("no-store");
    expect(await res.json()).toEqual({
      erro: "O app de caronas foi encerrado.",
    });
  });
});
