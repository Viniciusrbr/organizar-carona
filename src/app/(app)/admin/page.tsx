import { redirect } from "next/navigation";

// App encerrado: o painel não existe mais. O proxy já redireciona antes de
// chegar aqui; isto é só uma segunda camada.
export default function AdminPage() {
  redirect("/");
}
