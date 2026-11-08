import { parsePhoneNumberFromString } from "libphonenumber-js";

/**
 * DDDs em uso no Brasil (Anatel). Não dá para confiar no libphonenumber-js
 * aqui: com os metadados "min" ele valida quase só o comprimento, e aceitava
 * "98765-4321" (sem DDD) como se "98" fosse DDD.
 */
const DDDS = new Set([
  11, 12, 13, 14, 15, 16, 17, 18, 19, 21, 22, 24, 27, 28, 31, 32, 33, 34, 35,
  37, 38, 41, 42, 43, 44, 45, 46, 47, 48, 49, 51, 53, 54, 55, 61, 62, 63, 64,
  65, 66, 67, 68, 69, 71, 73, 74, 75, 77, 79, 81, 82, 83, 84, 85, 86, 87, 88,
  89, 91, 92, 93, 94, 95, 96, 97, 98, 99,
]);

export type ErroTelefone =
  | "vazio"
  | "sem_ddd"
  | "ddd_invalido"
  | "fixo"
  | "estrangeiro"
  | "invalido";

export type ResultadoTelefone =
  | { ok: true; e164: string }
  | { ok: false; erro: ErroTelefone };

export const EXEMPLO_TELEFONE = "(91) 98765-4321";

export const MENSAGENS_TELEFONE: Record<ErroTelefone, string> = {
  vazio: "Informe seu WhatsApp.",
  sem_ddd: `Inclua o DDD. Ex.: ${EXEMPLO_TELEFONE}`,
  ddd_invalido: "Esse DDD não existe. Confira o número.",
  fixo: "Use um número de celular com WhatsApp.",
  estrangeiro: "Use um celular do Brasil, com DDD.",
  invalido: `Número inválido. Ex.: ${EXEMPLO_TELEFONE}`,
};

/**
 * Valida e normaliza um celular brasileiro digitado livremente para E.164
 * ("+5591987654321"). Só aceita celular completo: DDD válido + 9 dígitos
 * começando com 9.
 *
 * - ignora pontuação, espaços, parênteses e traços;
 * - aceita +55 / 0055 / 55 na frente e o "0" de discagem interurbana;
 * - celular antigo com 8 dígitos (DDD + 8 dígitos começando com 6-9) ganha o 9
 *   inicial: "(83) 9371-2632" → "+5583993712632".
 */
export function validarTelefone(entrada: string): ResultadoTelefone {
  const texto = entrada.trim();
  let digitos = texto.replace(/\D/g, "");
  if (!digitos) return { ok: false, erro: "vazio" };

  if (texto.startsWith("+") || digitos.startsWith("00")) {
    if (digitos.startsWith("00")) digitos = digitos.slice(2);
    if (!digitos.startsWith("55")) return { ok: false, erro: "estrangeiro" };
    digitos = digitos.slice(2);
  } else if (
    (digitos.length === 12 || digitos.length === 13) &&
    digitos.startsWith("55")
  ) {
    // "55 91 98765-4321" digitado sem "+"
    digitos = digitos.slice(2);
  }

  // zero de discagem interurbana: "091987654321"
  if (
    digitos.startsWith("0") &&
    (digitos.length === 11 || digitos.length === 12)
  ) {
    digitos = digitos.slice(1);
  }

  // só o número, sem DDD: "98765-4321" ou "8765-4321"
  if (digitos.length === 8 || digitos.length === 9) {
    return { ok: false, erro: "sem_ddd" };
  }
  if (digitos.length !== 10 && digitos.length !== 11) {
    return { ok: false, erro: "invalido" };
  }

  if (!DDDS.has(Number(digitos.slice(0, 2)))) {
    return { ok: false, erro: "ddd_invalido" };
  }

  if (digitos.length === 10) {
    // DDD + 8 dígitos: celular antigo (6-9) ganha o 9; 2-5 é fixo
    if (!/^[6-9]$/.test(digitos[2])) return { ok: false, erro: "fixo" };
    digitos = `${digitos.slice(0, 2)}9${digitos.slice(2)}`;
  }

  if (digitos[2] !== "9") return { ok: false, erro: "invalido" };

  return { ok: true, e164: `+55${digitos}` };
}

/** E.164 do celular, ou null se inválido (ver validarTelefone). */
export function normalizarTelefone(entrada: string): string | null {
  const r = validarTelefone(entrada);
  return r.ok ? r.e164 : null;
}

/**
 * Máscara do input enquanto a pessoa digita: "91987654321" → "(91) 98765-4321".
 * Tira +55/55 colado na frente e o 0 de discagem; limita a 11 dígitos.
 */
export function mascararTelefone(valor: string): string {
  let d = valor.replace(/\D/g, "");
  if ((valor.trim().startsWith("+") || d.length > 11) && d.startsWith("55")) {
    d = d.slice(2);
  }
  if (d.startsWith("0")) d = d.slice(1);
  d = d.slice(0, 11);

  if (d.length === 0) return "";
  if (d.length <= 2) return `(${d}`;
  const ddd = d.slice(0, 2);
  const resto = d.slice(2);
  if (resto.length <= 4) return `(${ddd}) ${resto}`;
  const corte = resto.length === 9 ? 5 : 4;
  return `(${ddd}) ${resto.slice(0, corte)}-${resto.slice(corte)}`;
}

/** Formata E.164 brasileiro para exibição: "+5511999998888" → "(11) 99999-8888". */
export function formatarTelefone(e164: string): string {
  const numero = parsePhoneNumberFromString(e164);
  if (!numero) return e164;
  return numero.country === "BR"
    ? numero.formatNational()
    : numero.formatInternational();
}
