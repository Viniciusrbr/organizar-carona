import type { MetadataRoute } from "next";

/**
 * Permite instalar o site como app no celular (PWA). Não há service worker:
 * os navegadores atuais não exigem um para instalar, e assim não existe risco
 * de servir páginas velhas ou misturar sessões em cache.
 * /manifest.webmanifest e /icones precisam estar em ROTAS_PUBLICAS.
 */
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "Caronas Gen 2",
    short_name: "Caronas Gen 2",
    description:
      "Combine a carona entre o aeroporto e a Mariápolis Ginetta com quem chega no mesmo horário.",
    lang: "pt-BR",
    // "/" leva quem já confirmou a viagem direto para /proximos
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#fbf8f3",
    theme_color: "#fbf8f3",
    icons: [
      { src: "/icones/192", sizes: "192x192", type: "image/png" },
      { src: "/icones/512", sizes: "512x512", type: "image/png" },
      {
        src: "/icones/512",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}
