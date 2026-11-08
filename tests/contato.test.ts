import { describe, expect, it } from "vitest";
import {
  dadosDaPlanilha,
  diaHora,
  duracao,
  linkWhatsApp,
  localComPreposicao,
  localCurto,
  mensagemContato,
  primeiroNome,
  textoDiferenca,
} from "@/lib/contato";
import { chave } from "@/lib/texto";

describe("primeiroNome", () => {
  it("pega a primeira palavra e corrige a caixa", () => {
    expect(primeiroNome("MARIA GABRIELA Souza")).toBe("Maria");
    expect(primeiroNome("  pedrão ")).toBe("Pedrão");
    expect(primeiroNome("Fulana e Ciclana")).toBe("Fulana");
    expect(primeiroNome(null)).toBe("");
  });
});

describe("diferença de horário", () => {
  it("formata durações", () => {
    expect(duracao(40)).toBe("40 min");
    expect(duracao(-60)).toBe("1h");
    expect(duracao(70)).toBe("1h10");
    expect(duracao(125)).toBe("2h05");
  });

  it("descreve antes/depois por aba", () => {
    expect(textoDiferenca("chegada", 40)).toBe("chega 40 min depois de você");
    expect(textoDiferenca("partida", -70)).toBe("parte 1h10 antes de você");
    expect(textoDiferenca("chegada", 2)).toBe(
      "chega no mesmo horário que você",
    );
  });
});

describe("locais", () => {
  it("usa nomes curtos e preposições", () => {
    expect(localCurto({ codigo: "GRU", local: "Guarulhos (GRU)" })).toBe("GRU");
    expect(localCurto({ codigo: "OUTRO", local: " Barra Funda " })).toBe(
      "Barra Funda",
    );
    expect(localCurto({ codigo: null, local: null })).toBeNull();
    expect(localComPreposicao({ codigo: "TIETE", local: null }, "de")).toBe(
      "da Rodoviária Tietê",
    );
  });
});

describe("mensagem e link do WhatsApp", () => {
  it("monta a mensagem de chegada no horário de SP", () => {
    expect(
      mensagemContato({
        nome: "ANA Paula",
        secao: "chegada",
        codigo: "GRU",
        local: null,
        em: "2026-11-19T16:10:00+00:00",
      }),
    ).toBe(
      "Oi, Ana! Vi no app de caronas do Congresso Gen 2 que você chega em GRU no dia 19/11 por volta de 13:10. Bora dividir o transporte até a Mariápolis?",
    );
  });

  it("monta a mensagem de partida", () => {
    expect(
      mensagemContato({
        nome: "João",
        secao: "partida",
        codigo: "CGH",
        local: null,
        em: "2026-11-23T21:00:00Z",
      }),
    ).toBe(
      "Oi, João! Vi no app de caronas do Congresso Gen 2 que você parte de Congonhas no dia 23/11 por volta de 18:00. Bora dividir o transporte da Mariápolis até lá?",
    );
  });

  it("cai na mensagem geral sem dados de viagem", () => {
    expect(
      mensagemContato({
        nome: null,
        secao: null,
        codigo: null,
        local: null,
        em: null,
      }),
    ).toMatch(/^Oi! .*também vai ao congresso/);
  });

  it("gera o link wa.me sem o + e com o texto codificado", () => {
    expect(linkWhatsApp("+5511999998888", "Oi, tudo bem?")).toBe(
      "https://wa.me/5511999998888?text=Oi%2C%20tudo%20bem%3F",
    );
    expect(linkWhatsApp(null, "Oi")).toBeNull();
  });

  it("diaHora usa o fuso de SP", () => {
    expect(diaHora("2026-11-20T01:30:00Z")).toEqual({
      dia: "19/11",
      hora: "22:30",
    });
  });
});

describe("selo de dados da planilha", () => {
  it("vale para tudo que não tem confirmado_em", () => {
    // registro da planilha ou viagem vinculada e ainda não confirmada
    expect(dadosDaPlanilha(null)).toBe(true);
    expect(dadosDaPlanilha("2026-11-08T12:00:00Z")).toBe(false);
  });
});

describe("busca sem acento", () => {
  it("normaliza acentos e caixa", () => {
    expect(chave("  JOÃO  Cônego ")).toBe("joao conego");
  });
});
