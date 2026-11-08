import { parsePhoneNumberFromString } from "libphonenumber-js";

/**
 * Normaliza um telefone digitado livremente para E.164 (ex.: "+5511999998888").
 * Retorna null se não for um número válido.
 *
 * Regras para números brasileiros (sem "+" ou com "+55"):
 * - ignora pontuação, espaços, parênteses e traços;
 * - aceita "0" inicial de discagem (ex.: "011 99999-8888");
 * - celular antigo com 8 dígitos (DDD + 8 dígitos começando com 6-9) ganha o 9
 *   inicial: "(83) 9371-2632" → "+5583993712632".
 * Números com "+" e outro código de país são validados como estão.
 */
export function normalizarTelefone(entrada: string): string | null {
  const texto = entrada.trim();
  if (!texto) return null;

  let digitos = texto.replace(/\D/g, "");
  const internacional = texto.startsWith("+") || texto.startsWith("00");

  if (internacional) {
    if (texto.startsWith("00")) digitos = digitos.slice(2);
    if (!digitos.startsWith("55")) {
      const numero = parsePhoneNumberFromString(`+${digitos}`);
      return numero?.isValid() ? numero.number : null;
    }
    digitos = digitos.slice(2);
  } else if (digitos.length === 12 || digitos.length === 13) {
    // "55 11 99999-8888" digitado sem "+"
    if (digitos.startsWith("55")) digitos = digitos.slice(2);
  }

  // zero de discagem interurbana: "011999998888"
  if (
    digitos.startsWith("0") &&
    (digitos.length === 11 || digitos.length === 12)
  ) {
    digitos = digitos.slice(1);
  }

  // DDD + 8 dígitos de celular sem o 9
  if (digitos.length === 10 && /^[1-9]{2}[6-9]/.test(digitos)) {
    digitos = `${digitos.slice(0, 2)}9${digitos.slice(2)}`;
  }

  const numero = parsePhoneNumberFromString(digitos, "BR");
  return numero?.isValid() ? numero.number : null;
}

/** Formata E.164 brasileiro para exibição: "+5511999998888" → "(11) 99999-8888". */
export function formatarTelefone(e164: string): string {
  const numero = parsePhoneNumberFromString(e164);
  if (!numero) return e164;
  return numero.country === "BR"
    ? numero.formatNational()
    : numero.formatInternational();
}
