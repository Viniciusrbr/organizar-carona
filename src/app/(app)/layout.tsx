/**
 * Rotas autenticadas (o proxy já exige sessão).
 * - /boas-vindas: onboarding; quem já confirmou a viagem vai para /proximos.
 * - (confirmado)/: exige viagem com confirmado_em; sem ela, vai para
 *   /boas-vindas. Rotas novas do app devem ficar dentro desse grupo.
 *
 * A checagem fica no layout do grupo (e não aqui com base no pathname)
 * porque layouts não recebem o pathname e não re-renderizam na navegação.
 */
export default function AppLayout({ children }: LayoutProps<"/">) {
  return children;
}
