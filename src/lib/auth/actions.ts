"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import {
  ERRO_GENERICO,
  isErroAoSalvarUsuario,
  isErroEsperadoAuth,
  traduzirErroAuth,
} from "@/lib/auth/erros";
import { caminhoSeguro, ROTA_INICIAL_APP } from "@/lib/auth/rotas";
import { errosDeCampo, texto } from "@/lib/formulario";
import { relatarErro } from "@/lib/relatar-erro";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { MENSAGENS_TELEFONE, validarTelefone } from "@/lib/telefone";

export type EstadoForm = {
  erro?: string;
  sucesso?: string;
  campos?: Partial<Record<string, string>>;
  valores?: Record<string, string>;
};

const email = z
  .string()
  .trim()
  .toLowerCase()
  .pipe(z.email({ error: "Informe um e-mail válido." }));

const senhaNova = z
  .string()
  .min(8, { error: "A senha precisa ter pelo menos 8 caracteres." })
  .max(72, { error: "A senha pode ter no máximo 72 caracteres." });

/** Origin de quem chamou a action (ex.: "https://caronas.app", "http://localhost:3000"). */
async function origemDaRequisicao(): Promise<string | null> {
  const h = await headers();
  const origin = h.get("origin");
  if (origin) return origin;

  const host = h.get("x-forwarded-host") ?? h.get("host");
  if (!host) return null;
  const proto =
    h.get("x-forwarded-proto") ??
    (host.startsWith("localhost") ? "http" : "https");
  return `${proto}://${host}`;
}

async function telefoneJaCadastrado(telefone: string): Promise<boolean> {
  const { count, error } = await createAdminClient()
    .from("profiles")
    .select("id", { count: "exact", head: true })
    .eq("telefone", telefone);
  if (error) throw error;
  return (count ?? 0) > 0;
}

// -----------------------------------------------------------------------------
// Cadastro
// -----------------------------------------------------------------------------
const cadastroSchema = z.object({
  nome: z
    .string()
    .trim()
    .min(2, { error: "Informe seu nome." })
    .max(120, { error: "Nome muito longo." }),
  email,
  whatsapp: z.string().trim().min(1, { error: "Informe seu WhatsApp." }),
  senha: senhaNova,
  aceite: z.literal("on", {
    error: "Para usar o app, é preciso concordar com o compartilhamento.",
  }),
});

export async function cadastrar(
  _anterior: EstadoForm,
  formData: FormData,
): Promise<EstadoForm> {
  const valores = {
    nome: texto(formData, "nome"),
    email: texto(formData, "email"),
    whatsapp: texto(formData, "whatsapp"),
    aceite: texto(formData, "aceite"),
  };

  const parsed = cadastroSchema.safeParse({
    ...valores,
    senha: texto(formData, "senha"),
  });
  if (!parsed.success) {
    return { campos: errosDeCampo(parsed.error), valores };
  }

  const validacao = validarTelefone(parsed.data.whatsapp);
  if (!validacao.ok) {
    return {
      campos: { whatsapp: MENSAGENS_TELEFONE[validacao.erro] },
      valores,
    };
  }
  const telefone = validacao.e164;

  try {
    if (await telefoneJaCadastrado(telefone)) {
      return {
        campos: { whatsapp: "Este WhatsApp já está cadastrado." },
        valores,
      };
    }
  } catch (erro) {
    relatarErro("Erro ao checar telefone", erro);
    return { erro: ERRO_GENERICO, valores };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email: parsed.data.email,
    password: parsed.data.senha,
    options: {
      data: {
        nome: parsed.data.nome,
        telefone,
        // validado no trigger handle_new_user; a data é do servidor
        aceite_compartilhamento_em: new Date().toISOString(),
      },
    },
  });

  if (error) {
    // corrida: outra pessoa cadastrou o mesmo telefone entre a checagem e o signUp
    if (isErroAoSalvarUsuario(error)) {
      const duplicado = await telefoneJaCadastrado(telefone).catch(() => false);
      if (duplicado) {
        return {
          campos: { whatsapp: "Este WhatsApp já está cadastrado." },
          valores,
        };
      }
    }
    if (!isErroEsperadoAuth(error)) relatarErro("Erro no signUp", error);
    return { erro: traduzirErroAuth(error), valores };
  }

  if (!data.session) {
    // só acontece se "Confirm email" for religado no painel
    return {
      erro: "Cadastro criado, mas não foi possível entrar automaticamente. Entre com seu e-mail e senha.",
      valores,
    };
  }

  redirect(ROTA_INICIAL_APP);
}

// -----------------------------------------------------------------------------
// Login
// -----------------------------------------------------------------------------
const loginSchema = z.object({
  email,
  senha: z.string().min(1, { error: "Informe sua senha." }),
});

export async function entrar(
  _anterior: EstadoForm,
  formData: FormData,
): Promise<EstadoForm> {
  const valores = { email: texto(formData, "email") };
  const parsed = loginSchema.safeParse({
    ...valores,
    senha: texto(formData, "senha"),
  });
  if (!parsed.success) {
    return { campos: errosDeCampo(parsed.error), valores };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({
    email: parsed.data.email,
    password: parsed.data.senha,
  });
  if (error) {
    if (!isErroEsperadoAuth(error)) relatarErro("Erro no login", error);
    return { erro: traduzirErroAuth(error), valores };
  }

  redirect(caminhoSeguro(formData.get("next")));
}

// -----------------------------------------------------------------------------
// Recuperar senha (envia o e-mail)
// -----------------------------------------------------------------------------
export async function recuperarSenha(
  _anterior: EstadoForm,
  formData: FormData,
): Promise<EstadoForm> {
  const valores = { email: texto(formData, "email") };
  const parsed = z.object({ email }).safeParse(valores);
  if (!parsed.success) {
    return { campos: errosDeCampo(parsed.error), valores };
  }

  // Com o template padrão do Supabase, o link do e-mail volta para este
  // redirectTo com ?code= (PKCE). O code verifier fica em cookie neste
  // navegador, por isso o link precisa ser aberto no mesmo navegador.
  // O redirectTo precisa estar liberado em Auth > URL Configuration >
  // Redirect URLs; se não estiver, o Supabase cai no Site URL.
  const origem = await origemDaRequisicao();
  const supabase = await createClient();
  const { error } = await supabase.auth.resetPasswordForEmail(
    parsed.data.email,
    origem
      ? { redirectTo: `${origem}/auth/confirm?next=/redefinir-senha` }
      : undefined,
  );

  // Erros de limite/envio são mostrados; o resto não, para não revelar
  // quais e-mails têm conta.
  if (error) {
    if (!isErroEsperadoAuth(error)) {
      relatarErro("Erro em resetPasswordForEmail", error);
    }
    if (
      error.status === 429 ||
      error.code === "email_address_not_authorized" ||
      error.code === "email_address_invalid"
    ) {
      return { erro: traduzirErroAuth(error), valores };
    }
  }

  return {
    sucesso:
      "Se houver uma conta com esse e-mail, você vai receber um link para criar uma nova senha. Confira também a caixa de spam.",
  };
}

// -----------------------------------------------------------------------------
// Redefinir senha (já com a sessão de recuperação)
// -----------------------------------------------------------------------------
const redefinirSchema = z
  .object({ senha: senhaNova, confirmacao: z.string() })
  .refine((d) => d.senha === d.confirmacao, {
    error: "As senhas não conferem.",
    path: ["confirmacao"],
  });

export async function redefinirSenha(
  _anterior: EstadoForm,
  formData: FormData,
): Promise<EstadoForm> {
  const parsed = redefinirSchema.safeParse({
    senha: texto(formData, "senha"),
    confirmacao: texto(formData, "confirmacao"),
  });
  if (!parsed.success) {
    return { campos: errosDeCampo(parsed.error) };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.updateUser({
    password: parsed.data.senha,
  });
  if (error) {
    if (!isErroEsperadoAuth(error))
      relatarErro("Erro ao redefinir senha", error);
    return { erro: traduzirErroAuth(error) };
  }

  redirect(ROTA_INICIAL_APP);
}

// -----------------------------------------------------------------------------
// Sair
// -----------------------------------------------------------------------------
export async function sair() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}
