# Caronas Gen 2

> **Projeto encerrado.** O app funcionou durante o Congresso Gen 2 (novembro
> de 2026) e foi desligado depois do evento. Os dados pessoais dos
> participantes foram apagados em 24/11/2026. Hoje o site mostra só uma página
> de agradecimento com os números finais; qualquer outro endereço redireciona
> para ela e as APIs respondem `410 Gone`.

App para os participantes do **Congresso Gen 2** combinarem caronas entre
aeroportos/rodoviárias da região de São Paulo e o local do evento, a
**Mariápolis Ginetta**.

## Números finais

- 101 pessoas cadastradas
- 88 viagens confirmadas
- 158 contatos iniciados pelo app

## O que o app fazia

- Cadastro com nome, e-mail e WhatsApp (Supabase Auth), com aceite explícito
  de compartilhamento dos dados.
- Importação da planilha do Google Forms de chegadas e partidas: um parser
  tolerante a telefones em formatos variados, locais em texto livre, respostas
  duplicadas e datas suspeitas (marcadas para revisão). Quem já tinha
  respondido o formulário só precisava confirmar os dados.
- **Próximos de mim**: quem chega ou sai pelo mesmo aeroporto/rodoviária numa
  janela de horário (padrão ±2h), separado em chegada e partida.
- Lista geral de participantes, status da carona por trecho (procurando,
  combinado, tenho vagas, por conta própria) e botão "Entrar em contato" que
  abre o WhatsApp com uma mensagem pronta.
- Painel `/admin` só com contagens, prévia de links para o WhatsApp,
  instalação como app (PWA) e site fora dos buscadores.

## Stack

Next.js 16 (App Router, React 19), Supabase (Postgres com RLS em todas as
tabelas + Auth), Tailwind CSS 4 + shadcn/ui, zod, libphonenumber-js, Biome,
Vitest, Sentry e Vercel.

## Onde está o código das funcionalidades

O encerramento foi feito num commit separado ("encerra o app após o
congresso"). Para ver o app completo, navegue o histórico até o commit
anterior a ele. Boa parte do código continua no repositório (`src/lib`,
`src/components` e as páginas do app), mas não é mais acessível: o
`src/proxy.ts` redireciona tudo para `/` sem criar cliente Supabase, e as rotas
de API e o `/admin` foram trocados por respostas de encerramento.

As migrations do banco continuam em `supabase/migrations/`.

## Rodando localmente

```bash
pnpm install
pnpm dev     # http://localhost:3000
pnpm lint
pnpm test
pnpm build   # não precisa das variáveis do Supabase
```
