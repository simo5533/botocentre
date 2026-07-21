/**
 * Textes voix-off — BotoSchool motion commercial (~60 s)
 * Utiliser ce fichier pour l'enregistrement audio externe (pas de son intégré).
 */

export type VoiceoverScene = {
  id: number
  /** Début scène (secondes) */
  startSec: number
  /** Fin scène (secondes) */
  endSec: number
  label: string
  script: string
}

export const VOICEOVER_SCENES: VoiceoverScene[] = [
  {
    id: 1,
    startSec: 0,
    endSec: 5,
    label: "Intro",
    script:
      "Découvrez BotoSchool, le portail intelligent conçu pour moderniser la gestion des écoles privées.",
  },
  {
    id: 2,
    startSec: 5,
    endSec: 12,
    label: "Problèmes",
    script:
      "Entre administration, enseignants, parents, élèves et transport scolaire, les écoles ont besoin d'un outil centralisé, simple et efficace.",
  },
  {
    id: 3,
    startSec: 12,
    endSec: 20,
    label: "Portail unifié",
    script:
      "BotoSchool connecte l'administration, les professeurs, les parents et les élèves dans une seule plateforme fluide et sécurisée.",
  },
  {
    id: 4,
    startSec: 20,
    endSec: 32,
    label: "Modules quotidiens",
    script:
      "Les tâches répétitives sont simplifiées : suivi des absences, notes, bulletins, emplois du temps, communication et organisation administrative.",
  },
  {
    id: 5,
    startSec: 32,
    endSec: 42,
    label: "Fonctions intelligentes",
    script:
      "BotoSchool intègre des fonctions intelligentes pour structurer les données, automatiser les emplois du temps, accompagner l'orientation et faciliter les exports.",
  },
  {
    id: 6,
    startSec: 42,
    endSec: 50,
    label: "Transport live",
    script:
      "Avec le suivi du transport scolaire en direct, les parents sont informés et l'école gagne en confiance.",
  },
  {
    id: 7,
    startSec: 50,
    endSec: 57,
    label: "Bénéfices",
    script:
      "Résultat : une école mieux pilotée, une communication plus claire, moins d'erreurs et une expérience moderne pour toute la communauté scolaire.",
  },
  {
    id: 8,
    startSec: 57,
    endSec: 60,
    label: "Call to action",
    script: "BotoSchool, la solution intelligente pour digitaliser votre école.",
  },
]

export const TOTAL_VOICEOVER_DURATION_SEC = 60
