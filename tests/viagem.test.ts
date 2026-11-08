import { describe, expect, it } from "vitest";
import { instanteDeSaoPaulo, partesEmSaoPaulo } from "@/lib/fuso";
import {
  camposParaDestacar,
  type ValoresViagem,
  valoresDaLinha,
} from "@/lib/viagem/campos";
import {
  errosDaViagem,
  lerFormViagem,
  linhaDaViagem,
  viagemSchema,
} from "@/lib/viagem/schema";

describe("fuso de São Paulo", () => {
  it("converte data/hora de parede em SP para UTC", () => {
    expect(instanteDeSaoPaulo("2026-11-19", "14:30")).toBe(
      "2026-11-19T17:30:00.000Z",
    );
    // virada de dia em UTC
    expect(instanteDeSaoPaulo("2026-11-23", "22:15")).toBe(
      "2026-11-24T01:15:00.000Z",
    );
  });

  it("rejeita datas e horas inválidas", () => {
    expect(instanteDeSaoPaulo("2026-11-31", "10:00")).toBeNull();
    expect(instanteDeSaoPaulo("2026-11-19", "24:00")).toBeNull();
    expect(instanteDeSaoPaulo("19/11/2026", "10:00")).toBeNull();
    expect(instanteDeSaoPaulo("", "")).toBeNull();
  });

  it("exibe instantes do banco no horário de SP, qualquer que seja o formato", () => {
    expect(partesEmSaoPaulo("2026-11-19T17:30:00+00:00")).toEqual({
      data: "2026-11-19",
      hora: "14:30",
    });
    expect(partesEmSaoPaulo("2026-11-19T13:10:00-03:00")).toEqual({
      data: "2026-11-19",
      hora: "13:10",
    });
    expect(partesEmSaoPaulo("2026-11-20T01:00:00Z")).toEqual({
      data: "2026-11-19",
      hora: "22:00",
    });
    expect(partesEmSaoPaulo(null)).toEqual({ data: "", hora: "" });
  });

  it("ida e volta preserva o horário", () => {
    const iso = instanteDeSaoPaulo("2026-11-21", "00:05");
    expect(partesEmSaoPaulo(iso)).toEqual({
      data: "2026-11-21",
      hora: "00:05",
    });
  });
});

function form(campos: Record<string, string>): FormData {
  const fd = new FormData();
  for (const [k, v] of Object.entries(campos)) fd.set(k, v);
  return fd;
}

const VALIDO = {
  chegada_meio: "aviao",
  chegada_codigo: "GRU",
  chegada_data: "2026-11-19",
  chegada_hora: "13:10",
  chegada_voo: " LATAM LA3301 ",
  partida_meio: "onibus",
  partida_codigo: "TIETE",
  partida_data: "2026-11-23",
  partida_hora: "18:00",
  partida_voo: "isso some",
  observacoes: "  ",
};

function validar(campos: Record<string, string>) {
  return viagemSchema.safeParse(lerFormViagem(form(campos)));
}

describe("viagemSchema", () => {
  it("aceita uma viagem válida e gera as colunas de viagens", () => {
    const r = validar(VALIDO);
    expect(r.success).toBe(true);
    if (!r.success) return;
    expect(linhaDaViagem(r.data)).toEqual({
      chegada_meio: "aviao",
      chegada_codigo: "GRU",
      chegada_local: "Aeroporto de Guarulhos (GRU)",
      chegada_em: "2026-11-19T16:10:00.000Z",
      chegada_voo: "LATAM LA3301",
      partida_meio: "onibus",
      partida_codigo: "TIETE",
      partida_local: "Rodoviária Tietê",
      partida_em: "2026-11-23T21:00:00.000Z",
      // voo só vale para avião
      partida_voo: null,
      observacoes: null,
    });
  });

  it("exige todos os campos com mensagens por campo", () => {
    const r = validar({});
    expect(r.success).toBe(false);
    if (r.success) return;
    const erros = errosDaViagem(r.error);
    expect(erros).toMatchObject({
      chegada_meio: "Escolha o meio de transporte.",
      chegada_codigo: "Escolha o local.",
      chegada_data: "Informe a data.",
      chegada_hora: "Informe o horário.",
      partida_meio: "Escolha o meio de transporte.",
    });
  });

  it("exige o texto livre quando o local é OUTRO", () => {
    const r = validar({ ...VALIDO, chegada_codigo: "OUTRO" });
    expect(r.success).toBe(false);
    if (r.success) return;
    expect(errosDaViagem(r.error)).toHaveProperty("chegada_local");

    const ok = validar({
      ...VALIDO,
      chegada_codigo: "OUTRO",
      chegada_local: " Barra Funda ",
    });
    expect(ok.success && ok.data.chegada.local).toBe("Barra Funda");
  });

  it("rejeita datas fora da janela do evento (ex.: ano 2029 da planilha)", () => {
    const r = validar({ ...VALIDO, chegada_data: "2029-11-19" });
    expect(r.success).toBe(false);
    if (r.success) return;
    expect(errosDaViagem(r.error).chegada_data).toMatch(/entre 15\/11/);
  });

  it("a partida precisa ser depois da chegada", () => {
    const r = validar({
      ...VALIDO,
      partida_data: "2026-11-19",
      partida_hora: "13:10",
    });
    expect(r.success).toBe(false);
    if (r.success) return;
    expect(errosDaViagem(r.error)).toEqual({
      partida_data: "A partida precisa ser depois da chegada.",
    });
  });

  it("rejeita meio/local fora do enum", () => {
    const r = validar({ ...VALIDO, chegada_meio: "foguete" });
    expect(r.success).toBe(false);
  });
});

describe("formulário a partir do banco", () => {
  it("converte linha em valores do form no horário de SP", () => {
    const valores: ValoresViagem = valoresDaLinha({
      chegada_meio: "aviao",
      chegada_codigo: "OUTRO",
      chegada_local: "Aeroporto de Recife",
      chegada_em: "2026-11-19T16:10:00+00:00",
      chegada_voo: "AZUL 4050",
      partida_meio: null,
      partida_codigo: "GRU",
      partida_local: "Guarulhos (GRU)",
      partida_em: null,
      partida_voo: null,
      observacoes: "Cadeira de rodas",
    });
    expect(valores.chegada).toEqual({
      meio: "aviao",
      codigo: "OUTRO",
      local: "Aeroporto de Recife",
      data: "2026-11-19",
      hora: "13:10",
      voo: "AZUL 4050",
    });
    // local conhecido: o texto livre da planilha não aparece
    expect(valores.partida).toEqual({
      meio: "",
      codigo: "GRU",
      local: "",
      data: "",
      hora: "",
      voo: "",
    });
    expect(valores.observacoes).toBe("Cadeira de rodas");
  });

  it("mapeia campos_revisao para os campos do formulário", () => {
    expect(
      camposParaDestacar(["telefone", "chegada_em", "partida_codigo"]).sort(),
    ).toEqual(
      [
        "chegada_data",
        "chegada_hora",
        "partida_codigo",
        "partida_local",
      ].sort(),
    );
  });
});
