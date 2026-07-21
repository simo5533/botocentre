/**
 * Données des 4 posts social media BotoSchool
 * Modifier les textes et captions ici.
 */

export type SocialPostId = 1 | 2 | 3 | 4

export type SocialPostTheme = "problem" | "solution" | "intelligent" | "demo"

export type SocialPostData = {
  id: SocialPostId
  theme: SocialPostTheme
  label: string
  /** Titre principal sur le visuel */
  headline: string
  /** Sous-texte sur le visuel */
  subheadline: string
  /** CTA discret sur le visuel */
  cta: string
  /** Caption Facebook / Instagram — copier-coller */
  caption: string
  /** Items visuels (cartes, modules, bénéfices…) */
  items?: string[]
  /** Bénéfices rapides (post 4) */
  benefits?: string[]
}

export const SOCIAL_POSTS: SocialPostData[] = [
  {
    id: 1,
    theme: "problem",
    label: "Post 1 — Problème",
    headline: "Votre école mérite mieux qu'une gestion dispersée.",
    subheadline:
      "Absences, notes, parents, transport, bulletins… tout devient difficile quand les outils ne sont pas connectés.",
    cta: "Découvrez une gestion plus simple.",
    items: ["Absences", "Notes", "Parents", "Transport", "Bulletins", "Paiements"],
    caption: `Gérer une école privée demande aujourd'hui plus qu'un simple tableau Excel ou des groupes WhatsApp.

Entre l'administration, les professeurs, les parents, les élèves, les absences, les notes, le transport et les bulletins, les informations peuvent vite devenir dispersées.

BotoSchool est conçu pour aider les écoles privées à centraliser leur gestion dans un portail moderne, clair et intelligent.`,
  },
  {
    id: 2,
    theme: "solution",
    label: "Post 2 — Solution",
    headline: "Un seul portail pour toute votre école.",
    subheadline:
      "Administration, professeurs, parents et élèves connectés dans une seule plateforme.",
    cta: "Centralisez votre gestion scolaire.",
    items: ["Administration", "Professeurs", "Parents", "Élèves"],
    caption: `BotoSchool réunit les acteurs essentiels de l'école dans un seul portail intelligent.

L'administration pilote l'organisation.
Les professeurs suivent leurs classes.
Les parents restent informés.
Les élèves accèdent à leurs informations.

Une seule plateforme pour améliorer la communication, réduire les erreurs et donner une image moderne à votre établissement.`,
  },
  {
    id: 3,
    theme: "intelligent",
    label: "Post 3 — Fonctions intelligentes",
    headline: "Des fonctions intelligentes pensées pour les écoles.",
    subheadline: "Automatisation, organisation, suivi et pilotage en temps réel.",
    cta: "Passez à une école intelligente.",
    items: [
      "Base de données école",
      "Synchronisation Massar",
      "Emploi du temps automatique",
      "Export bulletins vers Excel",
      "Orientation & concours",
      "Transport scolaire live",
    ],
    caption: `BotoSchool n'est pas seulement un logiciel de gestion scolaire.

C'est un portail intelligent qui aide l'école à automatiser les tâches répétitives et à mieux organiser ses données.

Fonctions phares :
• Création automatique de base de données école
• Synchronisation Massar
• Emploi du temps automatique
• Export des bulletins vers Excel
• Orientation et concours
• Transport scolaire en live avec notifications parents

L'objectif est simple : gagner du temps, réduire les erreurs et permettre à l'école de mieux piloter son activité.`,
  },
  {
    id: 4,
    theme: "demo",
    label: "Post 4 — Démonstration",
    headline: "Digitalisez votre école dès aujourd'hui.",
    subheadline:
      "Une solution complète pour gérer, communiquer et piloter votre établissement.",
    cta: "Contactez-nous pour une démo personnalisée.",
    benefits: [
      "Gain de temps",
      "Moins d'erreurs",
      "Parents mieux informés",
      "Gestion plus professionnelle",
    ],
    caption: `Votre école veut gagner du temps, améliorer sa communication avec les parents et moderniser sa gestion ?

BotoSchool vous accompagne avec un portail complet pensé pour les écoles privées au Maroc.

• Gestion administrative
• Suivi des élèves
• Absences et retards
• Notes et bulletins
• Communication parents
• Transport scolaire live
• Fonctions intelligentes pour l'organisation et le pilotage

Demandez une démonstration et découvrez comment BotoSchool peut transformer la gestion de votre établissement.`,
  },
]

export function getSocialPost(id: SocialPostId): SocialPostData {
  return SOCIAL_POSTS.find((p) => p.id === id) ?? SOCIAL_POSTS[0]
}
