// Sentry no servidor (runtime Node). Carregado por src/instrumentation.ts.
import * as Sentry from "@sentry/nextjs";
import { OPCOES_SENTRY } from "@/lib/sentry/privacidade";

Sentry.init({ ...OPCOES_SENTRY });
