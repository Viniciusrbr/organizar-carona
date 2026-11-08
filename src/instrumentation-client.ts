// Sentry no navegador. Sem Session Replay, de propósito (privacidade).
import * as Sentry from "@sentry/nextjs";
import { OPCOES_SENTRY } from "@/lib/sentry/privacidade";

Sentry.init({
  ...OPCOES_SENTRY,
  replaysSessionSampleRate: 0,
  replaysOnErrorSampleRate: 0,
});

export const onRouterTransitionStart = Sentry.captureRouterTransitionStart;
