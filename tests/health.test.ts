import { beforeEach, describe, expect, it, vi } from "vitest";

const rpc = vi.fn();

vi.mock("@supabase/supabase-js", () => ({
  createClient: () => ({
    rpc: (...args: unknown[]) => ({
      abortSignal: () => rpc(...args),
    }),
  }),
}));

const { GET } = await import("@/app/api/health/route");

describe("GET /api/health", () => {
  beforeEach(() => {
    rpc.mockReset();
    vi.spyOn(console, "error").mockImplementation(() => {});
  });

  it("devolve ok sem a contagem", async () => {
    rpc.mockResolvedValue({ data: 123, error: null });
    const res = await GET();
    expect(rpc).toHaveBeenCalledWith("contar_participantes");
    expect(res.status).toBe(200);
    expect(res.headers.get("cache-control")).toContain("no-store");
    expect(await res.json()).toEqual({ ok: true, banco: "ok" });
  });

  it("devolve 503 sem detalhes quando o banco devolve erro", async () => {
    rpc.mockResolvedValue({
      data: null,
      error: { message: "connection refused", code: "PGRST000" },
    });
    const res = await GET();
    expect(res.status).toBe(503);
    expect(res.headers.get("cache-control")).toContain("no-store");
    expect(await res.json()).toEqual({ ok: false, banco: "erro" });
  });

  it("devolve 503 quando a chamada estoura o tempo", async () => {
    rpc.mockRejectedValue(new DOMException("timeout", "TimeoutError"));
    const res = await GET();
    expect(res.status).toBe(503);
    expect(await res.json()).toEqual({ ok: false, banco: "erro" });
  });
});
