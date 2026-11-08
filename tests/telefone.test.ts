import { describe, expect, it } from "vitest";
import {
  MENSAGENS_TELEFONE,
  mascararTelefone,
  normalizarTelefone,
  validarTelefone,
} from "@/lib/telefone";

const erro = (entrada: string) => {
  const r = validarTelefone(entrada);
  return r.ok ? null : r.erro;
};

describe("validarTelefone", () => {
  it("rejeita número sem DDD (o bug do cadastro)", () => {
    expect(erro("98765-4321")).toBe("sem_ddd");
    expect(erro("987654321")).toBe("sem_ddd");
    expect(erro("8765-4321")).toBe("sem_ddd");
    expect(MENSAGENS_TELEFONE.sem_ddd).toBe(
      "Inclua o DDD. Ex.: (91) 98765-4321",
    );
  });

  it("rejeita DDD inexistente", () => {
    expect(erro("(20) 98765-4321")).toBe("ddd_invalido");
    expect(erro("(10) 98765-4321")).toBe("ddd_invalido");
    expect(erro("(52) 98765-4321")).toBe("ddd_invalido");
    expect(erro("+55 23 98765-4321")).toBe("ddd_invalido");
  });

  it("rejeita telefone fixo", () => {
    expect(erro("(11) 3456-7890")).toBe("fixo");
    expect(erro("(91) 2345-6789")).toBe("fixo");
    expect(erro("+55 11 3456-7890")).toBe("fixo");
  });

  it("rejeita 11 dígitos que não começam com 9 e números estrangeiros", () => {
    expect(erro("(11) 88765-4321")).toBe("invalido");
    expect(erro("+1 415 555 2671")).toBe("estrangeiro");
    expect(erro("12345")).toBe("invalido");
    expect(erro("   ")).toBe("vazio");
  });

  it.each([
    ["+55 91 98765-4321", "+5591987654321"],
    ["+5591987654321", "+5591987654321"],
    ["0055 91 98765-4321", "+5591987654321"],
    ["55 91 98765-4321", "+5591987654321"],
    ["(091) 98765-4321", "+5591987654321"],
    ["(91) 98765-4321", "+5591987654321"],
    // DDD 55 (RS) não é confundido com o código do país
    ["(55) 98765-4321", "+5555987654321"],
  ])("aceita celular completo %j", (entrada, esperado) => {
    expect(normalizarTelefone(entrada)).toBe(esperado);
  });

  it.each([
    ["(86)999310017", "+5586999310017"],
    ["71 98423-6301 ", "+5571984236301"],
    ["+55 51 9997-7568", "+5551999977568"], // 8 dígitos com +55: ganha o 9
    ["85.996.193.383", "+5585996193383"],
    ["(82) 9 9195-3730", "+5582991953730"],
    ["8393712632", "+5583993712632"], // DDD + 8 dígitos sem o 9
  ])("continua aceitando o formato da planilha %j", (entrada, esperado) => {
    expect(normalizarTelefone(entrada)).toBe(esperado);
  });
});

describe("mascararTelefone", () => {
  it.each([
    ["", ""],
    ["9", "(9"],
    ["91", "(91"],
    ["919", "(91) 9"],
    ["918765", "(91) 8765"],
    ["9198765432", "(91) 9876-5432"],
    ["91987654321", "(91) 98765-4321"],
    ["919876543219999", "(91) 98765-4321"],
    ["+55 91 98765-4321", "(91) 98765-4321"],
    ["5591987654321", "(91) 98765-4321"],
    ["091987654321", "(91) 98765-4321"],
  ])("%j → %j", (entrada, esperado) => {
    expect(mascararTelefone(entrada)).toBe(esperado);
  });

  it("o valor mascarado é aceito pela validação", () => {
    expect(normalizarTelefone(mascararTelefone("91987654321"))).toBe(
      "+5591987654321",
    );
  });
});
