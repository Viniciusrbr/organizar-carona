import { respostaEncerrada } from "@/lib/encerramento";

// App encerrado: não registra mais cliques. O proxy já responde 410 antes de
// chegar aqui; isto é só uma segunda camada.
export function POST() {
  return respostaEncerrada();
}
