import type { MetadataRoute } from "next"

/** Manifest PWA — installable sur l'écran d'accueil (mobile / desktop). */
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "BoToSchool — Portail scolaire",
    short_name: "BoToSchool",
    description:
      "BoToSchool centralise la scolarité, la communication et les services de votre établissement.",
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#E8F2FF",
    theme_color: "#2563EB",
    lang: "fr",
    dir: "ltr",
    categories: ["education", "productivity"],
    icons: [
      {
        src: "/logos/botoschool-logo-header-cropped.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/logos/botoschool-logo-full.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/logos/botoschool-logo-header-cropped.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  }
}
