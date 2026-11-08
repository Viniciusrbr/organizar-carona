// Chama a rota de sincronização no servidor local (pnpm dev precisa estar rodando).
// Uso: pnpm sync:local            → sincroniza de verdade
//      pnpm sync:local --dry-run  → só baixa e processa, sem gravar
// Porta/host: SYNC_LOCAL_URL (padrão http://localhost:3000)

const base = process.env.SYNC_LOCAL_URL ?? "http://localhost:3000";
const segredo = process.env.SYNC_SECRET;
const dryRun = process.argv.includes("--dry-run");

if (!segredo) {
  console.error("SYNC_SECRET não encontrado no .env.local");
  process.exit(1);
}

const url = `${base}/api/sync-planilha${dryRun ? "?dry_run=1" : ""}`;

let res;
try {
  res = await fetch(url, {
    method: "POST",
    headers: { "x-sync-secret": segredo },
  });
} catch (erro) {
  console.error(
    `Não consegui chamar ${url}. O servidor está rodando (pnpm dev)?`,
  );
  console.error(erro.cause?.message ?? erro.message);
  process.exit(1);
}

const corpo = await res.text();
try {
  console.log(JSON.stringify(JSON.parse(corpo), null, 2));
} catch {
  console.log(corpo);
}
process.exit(res.ok ? 0 : 1);
