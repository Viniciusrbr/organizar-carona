import "server-only";
import { notFound } from "next/navigation";
import { ehAdmin } from "@/lib/admin/emails";
import { createClient } from "@/lib/supabase/server";

/**
 * Libera o painel só para os e-mails em ADMIN_EMAILS (variável de servidor).
 * Quem não é admin recebe 404, para a rota nem parecer existir. Chamar no
 * topo da página, antes de qualquer consulta com o cliente admin.
 */
export async function exigirAdmin(): Promise<void> {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (!ehAdmin(data?.claims?.email, process.env.ADMIN_EMAILS)) notFound();
}
