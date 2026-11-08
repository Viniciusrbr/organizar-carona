# Organizar Carona

App para participantes de um encontro nacional em São Paulo combinarem caronas entre aeroportos/rodoviárias e o local do evento. As pessoas vêm de vários estados, a maioria de avião.

## Stack

- Next.js 16 (App Router, React 19, React Compiler) — a convenção de "middleware" agora é `proxy.ts` na raiz, com função exportada `proxy`.
- Supabase (Postgres + Auth com e-mail/senha), via `@supabase/ssr` e `@supabase/supabase-js`. Nunca usar `@supabase/auth-helpers-nextjs`.
- Tailwind CSS 4 + shadcn/ui.
- Biome para lint/format (`npm run lint`, `npm run format`). Rodar o lint antes de considerar uma tarefa concluída.
- Validação com zod. Mutations via Server Actions.
- Telefones normalizados para E.164 com `libphonenumber-js` (padrão BR).

## Variáveis de ambiente

- `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` — públicas.
- `SUPABASE_SECRET_KEY` — somente servidor (usada apenas na sincronização da planilha). Nunca importar em código de cliente.
- `PLANILHA_CSV_URL` — URL de exportação CSV da planilha pública do Google.
- `SYNC_SECRET` — segredo exigido no header da rota de sincronização.

## Banco de dados

- Migrations em `supabase/migrations/` (Supabase CLI). Nunca alterar o schema remoto direto pelo MCP; escrever a migration e eu aplico com `npx supabase db push`.
- Tipos gerados em `lib/database.types.ts` (`npx supabase gen types typescript --linked`).
- RLS habilitado em TODAS as tabelas, sem exceção.
- Datas/horas armazenadas como `timestamptz`; o evento é no fuso `America/Sao_Paulo` e toda exibição/entrada usa esse fuso.

Tabelas principais:
- `profiles` — 1:1 com `auth.users` (nome, telefone E.164/WhatsApp). Criado por trigger no signup a partir do `user_metadata`.
- `viagens` — 1 por usuário: chegada e partida (meio de transporte, local, código do local, data/hora, cia/nº do voo), observações, `confirmado_em`.
- `planilha_registros` — cópia sincronizada da planilha pública (somente escrita pelo servidor com a secret key). Coluna `user_id` preenchida quando alguém reivindica o registro.

Locais conhecidos (normalizar texto livre da planilha para código): GRU (Guarulhos), CGH (Congonhas), VCP (Viracopos), TIETE (Rodoviária Tietê), OUTRO.

## Regras de negócio

- Só usuários autenticados veem participantes e telefones.
- "Próximos de mim": mesmo código de local e diferença de horário dentro de uma janela (padrão ±2h, ajustável), separado em abas Chegada e Partida.
- Lista geral inclui usuários do app e registros da planilha ainda não reivindicados (com selo "dados da planilha, não confirmados").
- Depois que alguém reivindica/confirma, o app é a fonte da verdade daquela pessoa; a planilha não sobrescreve.
- Botão "Entrar em contato" abre `https://wa.me/<telefone sem +>?text=<mensagem pré-preenchida>`.

## Convenções

- Interface toda em português do Brasil.
- Rotas autenticadas sob `app/(app)/`; públicas (landing, login, cadastro, recuperar senha) sob `app/(public)/`.
- SEO não é prioridade.
- Mobile first: a maioria vai usar pelo celular.