import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { parseCsv } from "@/lib/planilha/csv";
import { normalizarLocal, normalizarMeio } from "@/lib/planilha/normalizar";
import {
  ErroPlanilha,
  parsePlanilha,
  type RegistroPlanilha,
  registroSchema,
} from "@/lib/planilha/parser";
import { normalizarTelefone } from "@/lib/telefone";

const csv = readFileSync(
  path.join(__dirname, "fixtures/planilha-exemplo.csv"),
  "utf8",
);
const { registros, resumo } = parsePlanilha(csv);

function porNome(trecho: string): RegistroPlanilha {
  const r = registros.find((r) => r.nome?.includes(trecho));
  if (!r) throw new Error(`registro "${trecho}" não encontrado`);
  return r;
}

describe("CSV", () => {
  it("lê o cabeçalho de várias linhas e campos com vírgula/quebra de linha", () => {
    const linhas = parseCsv(csv);
    expect(linhas[0]).toHaveLength(13);
    expect(linhas[0][12]).toContain("\n");
    expect(linhas.slice(1).every((l) => l.length === 13)).toBe(true);
  });

  it("rejeita CSV com colunas inesperadas (ex.: Google devolveu HTML)", () => {
    expect(() => parsePlanilha("<html><body>Login</body></html>")).toThrow(
      ErroPlanilha,
    );
    expect(() => parsePlanilha("")).toThrow(ErroPlanilha);
  });

  it("todos os registros passam no schema (enums dos tipos gerados)", () => {
    for (const r of registros) {
      expect(registroSchema.safeParse(r).success).toBe(true);
    }
    expect(resumo.invalidas).toBe(0);
  });
});

describe("consentimento", () => {
  it("só importa linhas com consentimento", () => {
    expect(resumo.linhasCsv).toBe(16);
    expect(resumo.semConsentimento).toBe(1);
    expect(registros.some((r) => r.nome === "Seli")).toBe(false);
    expect(registros.every((r) => r.consentimento)).toBe(true);
  });
});

describe("mesma pessoa respondeu duas vezes", () => {
  it("fica a resposta com o carimbo mais recente para o telefone", () => {
    const ana = registros.filter((r) => r.telefone === "+5586999990001");
    expect(ana).toHaveLength(1);
    expect(ana[0].carimbo).toBe("2026-09-20T09:00:00-03:00");
    expect(ana[0].chegada_codigo).toBe("GRU");
    expect(resumo.duplicadasRemovidas).toBe(1);
  });
});

describe("telefones", () => {
  it.each([
    ["(86)999990001", "+5586999990001"],
    ["71 98888-0002 ", "+5571988880002"],
    ["+55 51 9888-0003", "+5551998880003"], // 8 dígitos com +55: ganha o 9
    ["85.988.880.004", "+5585988880004"],
    ["(82) 9 8888-0005", "+5582988880005"],
    ["8398880006", "+5583998880006"], // DDD + 8 dígitos sem o 9
  ])("normaliza %j", (entrada, esperado) => {
    expect(normalizarTelefone(entrada)).toBe(esperado);
  });

  it("chave_origem é o telefone E.164", () => {
    expect(porNome("Bruno").chave_origem).toBe("+5571988880002");
    expect(porNome("Fábio").telefone).toBe("+5583998880006");
  });

  it("telefone inválido: chave linha:<hash>, telefone nulo e revisão", () => {
    const gabi = porNome("Gabi");
    expect(gabi.telefone).toBeNull();
    expect(gabi.telefone_original).toBe("12345");
    expect(gabi.chave_origem).toMatch(/^linha:[0-9a-f]{16}$/);
    expect(gabi.campos_revisao).toContain("telefone");
  });

  it("hash da linha é estável entre execuções", () => {
    const outra = parsePlanilha(csv).registros.find((r) =>
      r.nome?.includes("Gabi"),
    );
    expect(outra?.chave_origem).toBe(porNome("Gabi").chave_origem);
  });
});

describe("espaços sobrando", () => {
  it("apara nome, telefone e locais", () => {
    const bruno = porNome("Bruno");
    expect(bruno.nome).toBe("Bruno Exemplo");
    expect(bruno.telefone_original).toBe("71 98888-0002");
    expect(porNome("Talita").chegada_local).toBe("Terminal Rodoviário Tietê");
  });

  it("guarda a linha original sem alterar em raw", () => {
    expect(porNome("Bruno").raw.nome).toBe(" Bruno Exemplo ");
  });
});

describe("locais em texto livre", () => {
  it.each([
    ["Aeroporto de Guarulhos", "GRU"],
    ["Guarulhos (GRU)", "GRU"],
    ["GRU GUARULHOS, BRASIL", "GRU"],
    ["Aeroporto Internacional de Guarulhos- SP", "GRU"],
    ["aeroporto de congonhas", "CGH"],
    ["Conhonhas", "CGH"],
    ["Aeroporto de São Paulo/Congonhas", "CGH"],
    ["CGH ", "CGH"],
    ["Viracopos  - Campinas", "VCP"],
    ["Aeroporto Vira Copos / Campinaa", "VCP"],
    ["Rodoviária Tietê", "TIETE"],
    ["Terminal Rodoviário", "TIETE"],
    ["Mariápolis Ginetta", "MARIAPOLIS"],
    ["Centro mariapoles", "MARIAPOLIS"],
    ["Aeroporto de Brasília", "OUTRO"],
    [".", "OUTRO"],
  ])("%j → %s", (texto, codigo) => {
    expect(normalizarLocal(texto)).toBe(codigo);
  });

  it("local vazio fica nulo, não OUTRO", () => {
    expect(normalizarLocal(null)).toBeNull();
  });

  it("local de saída com trajeto usa o destino (o aeroporto)", () => {
    expect(porNome("Bruno").partida_codigo).toBe("GRU");
    expect(porNome("Carla").partida_codigo).toBe("VCP");
    expect(porNome("MARIA").partida_codigo).toBe("CGH");
    expect(
      normalizarLocal("Mariapolis Ginetta  》 Aeroporto Vira Copos / Campinaa"),
    ).toBe("VCP");
  });

  it("mantém o texto original do local", () => {
    expect(porNome("Carla").partida_local).toBe(
      "Mariapolis Ginetta 》 Aeroporto Vira Copos / Campinaa",
    );
  });

  it("lista no resumo os locais que caíram em OUTRO", () => {
    expect(resumo.locaisOutro).toEqual(
      expect.arrayContaining([
        { campo: "chegada_local", texto: "Aeroporto de Brasília" },
        { campo: "partida_local", texto: "." },
      ]),
    );
  });
});

describe("meio de transporte fora do padrão", () => {
  it("padrões conhecidos viram o enum", () => {
    expect(normalizarMeio("Avião").meio).toBe("aviao");
    expect(normalizarMeio("Ônibus").meio).toBe("onibus");
    expect(normalizarMeio("Carro").meio).toBe("carro");
  });

  it('"Avião + uber" e "Uber + avião" viram outro, com o texto em observações', () => {
    const diego = porNome("Diego");
    expect(diego.chegada_meio).toBe("outro");
    expect(diego.partida_meio).toBe("outro");
    expect(diego.observacoes).toContain(
      "Meio de transporte da chegada: Avião + uber",
    );
    expect(diego.observacoes).toContain(
      "Meio de transporte de saída: Uber + avião",
    );
  });

  it("respostas que não são meio de transporte viram outro", () => {
    expect(porNome("Heitor").partida_meio).toBe("outro");
    expect(porNome("Heitor").observacoes).toContain("Ficarei mais dias");
    const pedrao = porNome("Pedrão");
    expect(pedrao.partida_meio).toBe("outro");
    expect(pedrao.observacoes).toContain("Quero ficar no aeroporto");
  });
});

describe("observações", () => {
  it('"Precisa de algum suporte?" vira observações, inclusive com quebra de linha', () => {
    expect(porNome("Pedrão").observacoes).toContain(
      "Preciso de ajuda com bagagem, tenho uma mala grande",
    );
    expect(porNome("Fulana").observacoes).toBe(
      "Vamos de carro e temos 2 lugares sobrando",
    );
  });

  it('respostas vazias ("Não", ".") não viram observação', () => {
    expect(porNome("Carla").observacoes).toBeNull();
    expect(porNome("Bruno").observacoes).toBeNull();
  });
});

describe("datas", () => {
  it("converte para ISO no fuso de São Paulo", () => {
    expect(porNome("Bruno").chegada_em).toBe("2026-11-19T14:30:00-03:00");
    expect(porNome("Bruno").carimbo).toBe("2026-09-18T12:32:43-03:00");
  });

  it("ano 2029: importa, mas marca chegada_em para revisão", () => {
    const heitor = porNome("Heitor");
    expect(heitor.chegada_em).toBe("2029-11-19T07:10:00-03:00");
    expect(heitor.precisa_revisao).toBe(true);
    expect(heitor.campos_revisao).toContain("chegada_em");
  });

  it("mês 10 em vez de 11: marca partida_em", () => {
    const iara = porNome("Iara");
    expect(iara.partida_em).toBe("2026-10-22T19:30:00-03:00");
    expect(iara.campos_revisao).toEqual(["partida_em"]);
  });

  it("hora 00:00:00: marca partida_em", () => {
    const joao = porNome("João");
    expect(joao.campos_revisao).toEqual(["partida_em"]);
    expect(joao.precisa_revisao).toBe(true);
  });

  it("linha sem problemas não é marcada", () => {
    expect(porNome("Bruno").precisa_revisao).toBe(false);
    expect(porNome("Bruno").campos_revisao).toEqual([]);
  });
});

describe("nomes", () => {
  it("duas pessoas no nome: importa como está", () => {
    expect(porNome("Fulana").nome).toBe("Fulana Exemplo e Ciclana Exemplo");
  });

  it("apelidos e caixa alta são mantidos, só aparados", () => {
    expect(porNome("Pedrão").nome).toBe("Pedrão");
    expect(porNome("MARIA").nome).toBe("MARIA EXEMPLO DA SILVA");
  });
});

describe("resumo", () => {
  it("conta registros, telefones e revisões", () => {
    expect(resumo.registros).toBe(14);
    expect(resumo.telefonesNormalizados).toBe(13);
    expect(resumo.telefonesInvalidos).toBe(1);
    expect(resumo.precisaRevisao).toBe(4);
  });
});
