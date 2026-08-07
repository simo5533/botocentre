/** Logo BotoSchool (icône cerveau digital) — header, login, sidebars, favicon. */
export const PORTAL_HEADER_LOGO_SRC = "/logos/botoschool-logo-header-cropped.png"

/** Même logo pour le menu latéral. */
export const PORTAL_SIDEBAR_LOGO_SRC = "/logos/botoschool-logo-full.png"

/** Photo enveloppe — fond menu latéral uniquement. */
export const PORTAL_SIDEBAR_ENVELOPE_SRC = "/images/botoschool-hero-envelope-bg.png"

/** Fonds dédiés — barre / menu « Tous les services » par rôle. */
export const PORTAL_SERVICE_BAR_STUDENT_SRC = "/images/service-bar-student.png"
export const PORTAL_SERVICE_BAR_ADMIN_SRC = "/images/service-bar-admin.png"
export const PORTAL_SERVICE_BAR_PROF_SRC = "/images/service-bar-prof.png"
export const PORTAL_SERVICE_BAR_PARENT_SRC = "/images/service-bar-parent.png"

export type PortalServiceRole = "student" | "admin" | "prof" | "parent"

export const PORTAL_SERVICE_BAR_BY_ROLE: Record<PortalServiceRole, string> = {
  student: PORTAL_SERVICE_BAR_STUDENT_SRC,
  admin: PORTAL_SERVICE_BAR_ADMIN_SRC,
  prof: PORTAL_SERVICE_BAR_PROF_SRC,
  parent: PORTAL_SERVICE_BAR_PARENT_SRC,
}

/** Décor dashboard mobile — icône menu administration. */
export const PORTAL_DASHBOARD_DECO_SRC = "/images/botoschool-dashboard-deco.png"

/** Photo livre — fond bannière bleue « Tableau de bord IA » (plein écran). */
export const PORTAL_HERO_BOOK_BG_SRC = "/images/botoschool-hero-book-bg.png"

/** Ancien slogan retiré de l’UI (logo icône seul). */
export const PORTAL_MOBILE_TAGLINE = ""

/** Accroche affichée à côté du logo dans la barre d’en-tête. */
export const PORTAL_HEADER_TAGLINE = "Plateforme digital scolaire"

export const PORTAL_HEADER_INTRO = {
  titleDesktop: "Le portail intelligent de gestion scolaire",
  subtitleDesktop:
    "Administration, suivi pédagogique et IA au service de votre établissement",
  titleMobile: "Portail scolaire intelligent",
  titleMobileXs: "Portail intelligent",
} as const
