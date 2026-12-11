import type { MetadataRoute } from "next"

/** Manifest PWA — icône = logo cerveau seul (sans texte). */
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "BotoSchool — Cours de soutien",
    short_name: "BoTo",
    description:
      "Cours de soutien : groupes, suivi pédagogique, communication et agent IA.",
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#EEF3F8",
    theme_color: "#1E63E9",
    lang: "fr",
    dir: "ltr",
    categories: ["education", "productivity"],
    icons: [
      {
        src: "/icons/icon-192.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icons/icon-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icons/icon-maskable-192.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "maskable",
      },
      {
        src: "/icons/icon-maskable-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  }
}
