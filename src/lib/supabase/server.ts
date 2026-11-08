import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import type { Database } from "@/lib/database.types";

/**
 * Cliente Supabase para Server Components, Server Actions e Route Handlers.
 * Crie um novo cliente a cada uso (não guarde em variável global).
 */
export async function createClient() {
  const cookieStore = await cookies();

  return createServerClient<Database>(
    // biome-ignore lint/style/noNonNullAssertion: variável obrigatória no .env
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    // biome-ignore lint/style/noNonNullAssertion: variável obrigatória no .env
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            for (const { name, value, options } of cookiesToSet) {
              cookieStore.set(name, value, options);
            }
          } catch {
            // Chamado a partir de um Server Component, que não pode gravar
            // cookies. Pode ser ignorado: o proxy renova a sessão.
          }
        },
      },
    },
  );
}
