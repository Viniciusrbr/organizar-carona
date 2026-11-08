import { describe, expect, it } from "vitest";
import { ehAdmin, listaAdmins } from "@/lib/admin/emails";

describe("listaAdmins", () => {
  it("separa por vírgula, apara espaços, ignora vazios e normaliza a caixa", () => {
    expect([...listaAdmins(" Eu@Exemplo.com, outra@x.com ,, ")]).toEqual([
      "eu@exemplo.com",
      "outra@x.com",
    ]);
  });

  it("sem variável, lista vazia", () => {
    expect(listaAdmins(undefined).size).toBe(0);
    expect(listaAdmins("").size).toBe(0);
  });
});

describe("ehAdmin", () => {
  const ADMINS = "eu@exemplo.com, outra@x.com";

  it("aceita e-mail da lista, sem diferenciar caixa nem espaços", () => {
    expect(ehAdmin("eu@exemplo.com", ADMINS)).toBe(true);
    expect(ehAdmin(" EU@Exemplo.COM ", ADMINS)).toBe(true);
  });

  it("recusa quem não está na lista ou parece estar", () => {
    expect(ehAdmin("intruso@exemplo.com", ADMINS)).toBe(false);
    expect(ehAdmin("eu@exemplo.com.br", ADMINS)).toBe(false);
    expect(ehAdmin("eu@exemplo.com, outra@x.com", ADMINS)).toBe(false);
  });

  it("recusa sem e-mail ou sem ADMIN_EMAILS", () => {
    expect(ehAdmin(undefined, ADMINS)).toBe(false);
    expect(ehAdmin("", ADMINS)).toBe(false);
    expect(ehAdmin(123, ADMINS)).toBe(false);
    expect(ehAdmin("eu@exemplo.com", undefined)).toBe(false);
    expect(ehAdmin("eu@exemplo.com", " , ")).toBe(false);
  });
});
