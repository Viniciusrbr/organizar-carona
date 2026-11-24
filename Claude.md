# Organizar Carona

App para participantes do **Congresso Gen 2** combinarem caronas entre aeroportos/rodoviárias e o local do evento, a **Mariápolis Ginetta** (região de São Paulo). As pessoas vêm de vários estados, a maioria de avião. O evento é por volta de 19 a 23/11/2026.

## ENCERRADO (24/11/2026)

O app foi desligado depois do congresso e os dados pessoais foram apagados. O que vale agora (e se sobrepõe ao resto deste arquivo):

- `src/app/(public)/page.tsx` é uma página de agradecimento estática (`force-static`), sem Supabase nem sessão, com os números finais fixos no código.
- `src/proxy.ts` usa `src/lib/encerramento.ts`: só `/` e os arquivos de metadata (`/opengraph-image`, `/icones`, `/apple-icon`, `/manifest.webmanifest`, `/robots.txt`, `/favicon.ico`) passam; `/api/*` responde 410; o resto redireciona para `/` (307). Ele também apaga cookies `sb-*`. `updateSession` não é mais usado.
- As rotas de API e o `/admin` foram trocados por stubs (410 / `redirect("/")`). O código antigo está no histórico do git, no commit anterior ao encerramento.
- O build não depende das variáveis do Supabase.

## Stack

- Gerenciador de pacotes: **pnpm** (existe `pnpm-lock.yaml`; não usar npm/yarn).
- Código em `src/` (`src/app`, `src/lib`, `src/components`).
- Next.js 16 (App Router, React 19, React Compiler) — a convenção de "middleware" agora é `src/proxy.ts` (mesmo nível de `app/`), com função exportada `proxy`. A lógica fica em `src/lib/supabase/proxy.ts` (`updateSession`).
- Rotas públicas são uma lista explícita `ROTAS_PUBLICAS` no proxy; todo o resto exige login. Ao criar rota pública nova, incluí-la na lista. O parâmetro `?next=` do login só aceita caminhos internos (começa com `/` e não com `//`).
- Supabase (Postgres + Auth com e-mail/senha), via `@supabase/ssr` e `@supabase/supabase-js`. Nunca usar `@supabase/auth-helpers-nextjs`.
- Tailwind CSS 4 + shadcn/ui.
- Biome para lint/format (`npm run lint`, `npm run format`). Rodar o lint antes de considerar uma tarefa concluída.
- Validação com zod. Mutations via Server Actions.
- Telefones normalizados para E.164 com `libphonenumber-js` (padrão BR).

## Variáveis de ambiente

- `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` — públicas.
- `SUPABASE_SECRET_KEY` — somente servidor, via `src/lib/supabase/admin.ts` (protegido com `server-only`). Usada na sincronização da planilha e na checagem de telefone duplicado no cadastro. Nunca importar em código de cliente.
- Telefones: sempre normalizar com `src/lib/telefone.ts` (reaproveitar no parser da planilha).
- `PLANILHA_CSV_URL` — URL de exportação CSV da planilha pública do Google.
- `SYNC_SECRET` — segredo exigido no header da rota de sincronização.
- `ADMIN_EMAILS` — somente servidor; e-mails (separados por vírgula) que veem o `/admin`. Vazia = ninguém.
- `NEXT_PUBLIC_SITE_URL` — opcional; URL pública do site (ex.: `https://caronas.exemplo.com`), usada como `metadataBase` para a imagem de prévia de links. Na Vercel, sem ela, o Next usa o domínio de produção do projeto.

## Monitoramento de erros (Sentry)

- `@sentry/nextjs` v11. Config em `src/instrumentation.ts` (servidor/edge + `onRequestError`), `src/instrumentation-client.ts`, `sentry.server.config.ts`, `sentry.edge.config.ts` e `src/app/global-error.tsx`. Todas usam `OPCOES_SENTRY` de `src/lib/sentry/privacidade.ts`.
- Privacidade: no v11 `sendDefaultPii` não existe mais; o equivalente é `dataCollection`, que sem configuração coleta TUDO. Ele fica no modo mínimo (sem IP, cookies, corpos, query strings nem variáveis locais). O `beforeSend`/`beforeSendTransaction` (`limparEvento`) apaga telefones e e-mails. Sem Session Replay. Ligado só com `NODE_ENV=production`; `tracesSampleRate` 0.1.
- Erros TRATADOS (action que devolve mensagem genérica): usar `relatarErro(contexto, erro)` de `src/lib/relatar-erro.ts` em vez de `console.error`. Erros esperados de uso (senha errada, link expirado, `isErroEsperadoAuth`) ficam só no `console`. Nunca mandar ao Sentry nome/telefone em tags/extra nem `details` do Postgres.
- `GET /api/health` (pública, em `ROTAS_PUBLICAS`, sem cache): chama `contar_participantes()` como anon e devolve só `{ ok: true, banco: "ok" }` ou 503 `{ ok: false, banco: "erro" }`. Nunca expor a contagem nem detalhes do erro. Falha vai só para o log (o monitor que chama a rota é quem alerta).
- Vercel Web Analytics (`<Analytics />`) e Speed Insights no layout raiz.
- Variáveis: `NEXT_PUBLIC_SENTRY_DSN` (sem ela o SDK não envia nada), `SENTRY_AUTH_TOKEN`, `SENTRY_ORG` e `SENTRY_PROJECT` (só no build, para os source maps).

## Prévia de links (WhatsApp)

- `src/app/opengraph-image.tsx` gera a imagem 1200×630 no build, no estilo do convite oficial (Gen 60). Fontes e logo ficam em `assets/og/` (o `ImageResponse` exige .woff/.ttf, não woff2).
- `/opengraph-image` está em `ROTAS_PUBLICAS`: os robôs de prévia não têm sessão.

## Instalar como app (PWA)

- `src/app/manifest.ts` + ícones gerados (`src/app/icones/[tamanho]/route.tsx`, `src/app/apple-icon.tsx`, desenho em `src/lib/pwa/icone.tsx`). `/manifest.webmanifest`, `/icones` e `/apple-icon` estão em `ROTAS_PUBLICAS` (o navegador baixa sem sessão).
- Sem service worker, de propósito (não é exigido para instalar; evita cache de páginas com sessão).
- `src/components/instalar-app.tsx`: `CartaoInstalarApp` na landing e `AvisoInstalarApp` (dispensável por 7 dias) no layout `(confirmado)`. Android/Chrome usa o `beforeinstallprompt`; iPhone mostra o passo a passo do Safari; aberto como app, não aparece.

## Fora dos buscadores

O site não deve ser indexado (só entra quem tem o link). Três camadas: `robots` com `index: false` no metadata do layout raiz, header `X-Robots-Tag: noindex...` em todas as respostas (`next.config.ts`) e `src/app/robots.ts`, que LIBERA o rastreamento de propósito (bloquear impediria o Google de ler o noindex). Não criar sitemap. Páginas novas herdam o noindex do layout; não sobrescrever `robots` nelas.

## Banco de dados

- Migrations em `supabase/migrations/` (Supabase CLI). Nunca alterar o schema remoto direto pelo MCP; escrever a migration e eu aplico com `npx supabase db push`.
- Tipos gerados em `src/lib/database.types.ts` (`npx supabase gen types typescript --linked`).
- RLS habilitado em TODAS as tabelas, sem exceção.
- Datas/horas armazenadas como `timestamptz`; o evento é no fuso `America/Sao_Paulo` e toda exibição/entrada usa esse fuso.

Tabelas principais:
- `profiles` — 1:1 com `auth.users` (nome, telefone E.164/WhatsApp). Criado por trigger no signup a partir do `user_metadata`. O check só aceita celular BR (`^\+55[1-9][1-9]9[0-9]{8}$`). `authenticated` só pode dar UPDATE em `nome` (telefone não muda) e não pode dar DELETE (exclusão só via `auth.users`). O trigger exige `aceite_compartilhamento_em` (data ISO, gerada no servidor) no `user_metadata`, vindo do checkbox obrigatório do `/cadastro`.
- `viagens` — 1 por usuário: chegada e partida (meio de transporte, local, código do local, data/hora, cia/nº do voo), observações, `confirmado_em`. Também `status_ida`/`status_volta` (enum `status_carona`: procurando | combinado | tenho_vagas | por_conta_propria, padrão procurando; ida = chegada, volta = partida) e `pessoas_no_grupo` (1 a 8, padrão 1). Textos e regras em `src/lib/viagem/status.ts`.
- `planilha_registros` — cópia sincronizada da planilha pública (somente escrita pelo servidor com a secret key). Coluna `user_id` preenchida quando alguém reivindica o registro. `chave_origem` = telefone em E.164 (ou `linha:<hash de nome+carimbo>` se o telefone for inválido). Guarda também carimbo, observações, consentimento, `raw` (jsonb), `precisa_revisao` e `campos_revisao`. Campos de viagem são todos anuláveis e sem check de ordem (os dados da planilha têm erros).
- `contatos_cliques` — um registro por clique em "Entrar em contato": `user_id` (default `auth.uid()`), `origem_destino` (app/planilha), `aba` (proximos/participantes), `criado_em`. NUNCA guardar telefone nem quem é o destino. `authenticated` só tem INSERT nas colunas `origem_destino` e `aba` (policy: só o próprio clique); ninguém lê pelo cliente. `contatos_cliques_por_dia()` só para `service_role`.
- A sincronização grava via função `sincronizar_planilha(jsonb)` (security definer, só `service_role` executa), que faz upsert por `chave_origem` sem nunca alterar registros já vinculados nem trocar por resposta mais antiga.
- `vincular_registro_planilha` cria a viagem a partir do registro (sem `confirmado_em`) se o usuário ainda não tiver uma. Campos de viagem em `viagens` também são anuláveis; o check "partida depois da chegada" só vale quando os dois existem.

Locais conhecidos (normalizar texto livre da planilha para código): GRU (Guarulhos), CGH (Congonhas), VCP (Viracopos), TIETE (Rodoviária Tietê), MARIAPOLIS (sai/chega direto do evento, ex.: de carro), OUTRO.

## Planilha de origem (Google Forms)

- Exportação CSV pública: `https://docs.google.com/spreadsheets/d/1_jQyCwHM0xf4JHxnK-GkOE-87CnKe3CAmTnntZBzodQ/export?format=csv&gid=798129350`. Ela responde com redirect para `googleusercontent.com`; o fetch precisa seguir redirects.
- NUNCA usar o endpoint `gviz/tq`: ele infere a coluna Telefone como numérica e descarta telefones com parênteses, espaços ou traços.
- Colunas, nesta ordem: Carimbo de data/hora, Nome, Telefone, Meio de transporte da chegada, Local de chegada, Dia de chegada, Horário de chegada, Meio de transporte de saída, Local de saída, Dia de saída, Horário de saída, Precisa de algum suporte?, Autorização para compartilhamento de dados (cabeçalho longo, com quebras de linha).
- Datas `dd/MM/yyyy`, horas `HH:mm:ss`, carimbo `dd/MM/yyyy HH:mm:ss`, tudo no fuso de São Paulo.
- "Precisa de algum suporte?" vira `observacoes`. A coluna de autorização deve ser guardada; só importar linhas com consentimento.
- Fixture anonimizada com os casos difíceis: `tests/fixtures/planilha-exemplo.csv`.

Problemas reais encontrados nos dados (o parser precisa lidar com todos):
- Mesma pessoa respondeu duas vezes (resposta atualizada): vale a linha com o carimbo mais recente para aquele telefone.
- Telefones em formatos variados: `(86)999310017`, `71 98423-6301 `, `+55 51 9997-7568`, `85.996.193.383`, `(82) 9 9195-3730`. Há números de celular com 8 dígitos sem o 9 inicial (`8393712632`); normalizar inserindo o 9 quando o DDD + 8 dígitos começar com 6-9.
- Espaços sobrando no início/fim de quase todos os campos.
- Locais em texto livre: "Aeroporto de Guarulhos", "Guarulhos (GRU)", "GRU GUARULHOS, BRASIL", "Aeroporto Internacional de Guarulhos- SP", "aeroporto de congonhas", "Conhonhas" (erro de digitação), "Aeroporto de São Paulo/Congonhas", "Viracopos  - Campinas", "Aeroporto Vira Copos / Campinaa", "Rodoviária Tietê", "Terminal Rodoviário", "Mariápolis Ginetta", "Centro mariapoles".
- Local de saída descrevendo trajeto: "Da Mariapólis Ginetta para o aeroporto Internacional de Guarulhos- SP", "Mariapolis Ginetta 》 Aeroporto Vira Copos / Campinaa" → usar o DESTINO (o aeroporto), não o evento.
- Meio de transporte fora do padrão: "Avião  + uber", "Uber + avião", e respostas que não são meio de transporte ("Ficarei mais dias", um parágrafo de texto). Nesses casos: meio = OUTRO, texto original vai para observações.
- Datas com erro evidente: ano 2029, mês 10 em vez de 11. Datas fora da janela 15/11–30/11/2026 ou hora `00:00:00` → importar mas marcar o campo como "revisar" (`precisa_revisao = true` + lista dos campos suspeitos), para destacar na tela de confirmação.
- Uma linha com duas pessoas no nome ("Fulana e Ciclana"): importar como está; não tentar separar.
- Apelidos e nomes incompletos ("Pedrão", "Seli", só o primeiro nome) e caixa alta ("MARIA GABRIELA ..."): manter, só aparar espaços.

## Regras de negócio

- Só usuários autenticados veem participantes e telefones.
- "Próximos de mim": mesmo código de local e diferença de horário dentro de uma janela (padrão ±2h, ajustável), separado em abas Chegada e Partida.
- Lista geral inclui usuários do app e registros da planilha ainda não reivindicados (com selo "dados da planilha, não confirmados").
- Status da carona: os cards mostram um selo com o status e o número de pessoas. Quem está "combinado" ou "por_conta_propria" no trecho fica escondido por padrão, com "Mostrar todos" (`/proximos?todos=1`; em `/participantes`, só some quem resolveu todos os trechos que batem com os filtros). Registros da planilha valem "procurando" e grupo de 1 (definido nas views/funções).
- Depois que alguém reivindica/confirma, o app é a fonte da verdade daquela pessoa; a planilha não sobrescreve.
- Painel `/admin` (`src/app/(app)/admin/`, fora do grupo `(confirmado)`): `exigirAdmin()` de `src/lib/admin/acesso.ts` no topo da página, ANTES de usar o cliente admin; quem não é admin recebe `notFound()`. Sem `metadata` na página. Só contagens, nenhum dado pessoal.
- O clique no contato é registrado por `BotaoContato` (`navigator.sendBeacon` para `POST /api/contatos-cliques`, sem `preventDefault`/`await`), para não atrasar o WhatsApp. A rota exige sessão e grava com o cliente do usuário (RLS).
- Botão "Entrar em contato" abre `https://wa.me/<telefone sem +>?text=<mensagem pré-preenchida>`.

## Convenções

- Interface toda em português do Brasil.
- Rotas autenticadas sob `src/app/(app)/`; públicas (landing, login, cadastro, recuperar senha) sob `src/app/(public)/`.
- Rotas que exigem viagem confirmada ficam em `src/app/(app)/(confirmado)/` (o layout desse grupo redireciona para `/boas-vindas`). Só o onboarding (`/boas-vindas`) fica fora do grupo.
- Formulário de viagem: `src/components/viagem-form.tsx`; schema/conversões em `src/lib/viagem/`; fuso em `src/lib/fuso.ts` (nunca converter datas no cliente).
- SEO não é prioridade.
- Mobile first: a maioria vai usar pelo celular.