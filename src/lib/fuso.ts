/**
 * Datas e horas do evento, sempre no fuso de São Paulo, independentemente do
 * fuso do servidor ou do celular de quem usa o app.
 *
 * Os inputs nativos `type="date"` e `type="time"` trabalham com strings sem
 * fuso ("2026-11-19", "14:30"); a conversão de/para instante (timestamptz)
 * acontece só aqui, no servidor.
 */
export const FUSO_EVENTO = "America/Sao_Paulo";

const formatador = new Intl.DateTimeFormat("en-US", {
  timeZone: FUSO_EVENTO,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
  hourCycle: "h23",
});

function partes(instante: Date) {
  const p: Record<string, number> = {};
  for (const { type, value } of formatador.formatToParts(instante)) {
    if (type !== "literal") p[type] = Number(value);
  }
  return p as Record<
    "year" | "month" | "day" | "hour" | "minute" | "second",
    number
  >;
}

/** Diferença (em ms) entre o horário de parede em São Paulo e o UTC. */
function offsetMs(instante: Date): number {
  const p = partes(instante);
  const comoUtc = Date.UTC(
    p.year,
    p.month - 1,
    p.day,
    p.hour,
    p.minute,
    p.second,
  );
  return comoUtc - Math.floor(instante.getTime() / 1000) * 1000;
}

const p2 = (n: number) => String(n).padStart(2, "0");

/**
 * "2026-11-19" + "14:30" (horário de São Paulo) → ISO em UTC
 * ("2026-11-19T17:30:00.000Z"). Retorna null para data/hora inválida.
 */
export function instanteDeSaoPaulo(data: string, hora: string): string | null {
  const d = data.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  const h = hora.match(/^(\d{2}):(\d{2})(?::(\d{2}))?$/);
  if (!d || !h) return null;

  const [ano, mes, dia] = [Number(d[1]), Number(d[2]), Number(d[3])];
  const [hh, mm, ss] = [Number(h[1]), Number(h[2]), Number(h[3] ?? 0)];
  if (hh > 23 || mm > 59 || ss > 59) return null;

  const parede = Date.UTC(ano, mes - 1, dia, hh, mm, ss);
  const conferencia = new Date(parede);
  if (
    conferencia.getUTCFullYear() !== ano ||
    conferencia.getUTCMonth() !== mes - 1 ||
    conferencia.getUTCDate() !== dia
  ) {
    return null; // ex.: 31/11
  }

  // Duas passadas: o offset depende do próprio instante (horário de verão).
  let instante = parede - offsetMs(new Date(parede));
  const ajuste = offsetMs(new Date(instante));
  instante = parede - ajuste;

  return new Date(instante).toISOString();
}

/**
 * Instante (timestamptz do Supabase) → data e hora em São Paulo, no formato
 * dos inputs nativos: { data: "2026-11-19", hora: "14:30" }.
 */
export function partesEmSaoPaulo(iso: string | null | undefined): {
  data: string;
  hora: string;
} {
  if (!iso) return { data: "", hora: "" };
  const instante = new Date(iso);
  if (Number.isNaN(instante.getTime())) return { data: "", hora: "" };
  const p = partes(instante);
  return {
    data: `${p.year}-${p2(p.month)}-${p2(p.day)}`,
    hora: `${p2(p.hour)}:${p2(p.minute)}`,
  };
}

/** "2026-11-19" → "19/11/2026". */
export function dataBr(data: string): string {
  const [ano, mes, dia] = data.split("-");
  return `${dia}/${mes}/${ano}`;
}
