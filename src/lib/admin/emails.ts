/** "a@x.com, B@Y.com ,," → {"a@x.com", "b@y.com"}. */
export function listaAdmins(valor: string | undefined): Set<string> {
  return new Set(
    (valor ?? "")
      .split(",")
      .map((e) => e.trim().toLowerCase())
      .filter(Boolean),
  );
}

/** Sem ADMIN_EMAILS (ou vazia), ninguém é admin. */
export function ehAdmin(
  email: unknown,
  adminEmails: string | undefined,
): boolean {
  if (typeof email !== "string" || !email.trim()) return false;
  return listaAdmins(adminEmails).has(email.trim().toLowerCase());
}
