/**
 * Assets vidéo BotoSchool
 * plume-*-cutout.png = plumes détourées (sans fond violet/bleu)
 */

const BASE = "/assets/video-botoschool"

export const REEL_BRAND = {
  logo: `${BASE}/brand/logo-botoschool.png`,
  logoWhite: `${BASE}/brand/logo-botoschool-white.png`,
  plumeIa: `${BASE}/brand/plume-ia-cutout.png`,
  plumeTransition: `${BASE}/brand/plume-transition-cutout.png`,
  letterBackground: `${BASE}/brand/lettre-background.png`,
  botoHead: `${BASE}/brand/boto-head-icon.png`,
} as const

/** Captures UI produit */
export const REEL_UI = {
  dashboardAdmin: `${BASE}/ui/dashboard-admin.png`,
  espaceParent: `${BASE}/ui/espace-parent.png`,
  espaceProfesseur: `${BASE}/ui/espace-professeur.png`,
  espaceEleve: `${BASE}/ui/espace-eleve.png`,
  transportLive: `${BASE}/ui/transport-live.png`,
  communication: `${BASE}/ui/communication.png`,
  emploiDuTemps: `${BASE}/ui/emploi-du-temps.png`,
  bulletins: `${BASE}/ui/bulletins.png`,
  absences: `${BASE}/ui/absences.png`,
} as const

/** @deprecated Alias legacy ui-screens/ */
export const REEL_UI_SCREENS = {
  dashboardAdmin: REEL_UI.dashboardAdmin,
  espaceParent: REEL_UI.espaceParent,
  espaceProfesseur: REEL_UI.espaceProfesseur,
  espaceEleve: REEL_UI.espaceEleve,
  transportLive: REEL_UI.transportLive,
  communication: REEL_UI.communication,
  emploiDuTemps: REEL_UI.emploiDuTemps,
} as const

export const REEL_PROBLEM_SCENES = {
  whatsapp: `${BASE}/problem-scenes/whatsapp-ecole.png`,
  excel: `${BASE}/problem-scenes/excel-notes.png`,
  papier: `${BASE}/problem-scenes/papier-administration.png`,
  appels: `${BASE}/problem-scenes/appels-parents.png`,
} as const

export const REEL_FALLBACKS = {
  logo: "/logos/botoschool-logo-full.png",
  logoHeader: "/logos/botoschool-logo-header-cropped.png",
  plume: "/images/plume-card-ai.png",
  plumeHero: "/images/plume-card-hero.png",
  plumeTransition: "/images/plume-card-hero.png",
  letter: "/images/botoschool-hero-envelope-bg.png",
  botoHead: "/icons/icon-512.png",
  dashboardDeco: "/images/botoschool-dashboard-deco.png",
  envelope: "/images/botoschool-hero-envelope-bg.png",
} as const

export const REEL_PALETTE = {
  night: "#010812",
  deepBlue: "#041428",
  brandBlue: "#1D6FFF",
  cyan: "#38BDF8",
  lightBlue: "#7DD3FC",
  white: "#FFFFFF",
  slate: "#64748B",
  textDark: "#102A43",
} as const
