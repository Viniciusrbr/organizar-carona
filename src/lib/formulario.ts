import type { z } from "zod";

/** Primeira mensagem de erro de cada campo. */
export function errosDeCampo(erro: z.ZodError): Record<string, string> {
  const campos: Record<string, string> = {};
  for (const issue of erro.issues) {
    const campo = String(issue.path[0] ?? "");
    if (campo && !(campo in campos)) campos[campo] = issue.message;
  }
  return campos;
}

/** Valor de texto de um campo do FormData ("" se ausente ou arquivo). */
export function texto(formData: FormData, campo: string): string {
  const valor = formData.get(campo);
  return typeof valor === "string" ? valor : "";
}
