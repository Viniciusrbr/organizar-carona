import { respostaEncerrada } from "@/lib/encerramento";

// App encerrado: o monitor de disponibilidade não tem mais o que checar.
// O proxy já responde 410 antes de chegar aqui; isto é só uma segunda camada.
export function GET() {
  return respostaEncerrada();
}
