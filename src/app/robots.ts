import type { MetadataRoute } from "next";

/**
 * O site NÃO deve aparecer em buscadores, mas o rastreamento fica liberado de
 * propósito: se o robots.txt bloqueasse, o Google não leria o "noindex" das
 * páginas e ainda poderia listar a URL (sem conteúdo) a partir de links
 * externos. Quem impede a indexação é o noindex (meta tag no layout raiz e
 * header X-Robots-Tag no next.config.ts).
 */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/" },
  };
}
