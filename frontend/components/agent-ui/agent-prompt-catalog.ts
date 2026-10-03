import type { AICompanionPortal } from "./types"

export type AgentPromptItem = {
  template: string
  example?: string
  needsFill: boolean
}

export type AgentPromptGroup = {
  title: string
  items: AgentPromptItem[]
}

const ADMIN_PROMPTS: AgentPromptGroup[] = [
  {
    title: "Élèves",
    items: [
      { template: "liste élèves", needsFill: false },
      { template: "cherche (prénom nom)", example: "cherche Sara Benali", needsFill: true },
      { template: "ajoute (prénom) (nom) (email)", example: "ajoute Sara Benali sara@test.com", needsFill: true },
      { template: "supprime (prénom nom)", example: "supprime Omar Laasri", needsFill: true },
      { template: "supprime élève #(numéro)", example: "supprime élève #12", needsFill: true },
      { template: "bloque élève (prénom nom)", example: "bloque élève Omar Laasri", needsFill: true },
      { template: "débloque élève (prénom nom)", example: "débloque élève Omar Laasri", needsFill: true },
    ],
  },
  {
    title: "Classes / EDT",
    items: [
      { template: "liste classes", needsFill: false },
      { template: "crée classe (année) (niveau)", example: "crée classe 2ème année collège", needsFill: true },
      { template: "crée classe (année) primaire", example: "crée classe 5ème primaire", needsFill: true },
      { template: "supprime classe #(numéro)", example: "supprime classe #25", needsFill: true },
      { template: "génère emploi du temps classe #(numéro)", example: "génère emploi du temps classe #25", needsFill: true },
      { template: "génère emploi du temps (année) (niveau)", example: "génère emploi du temps 2ème année collège", needsFill: true },
    ],
  },
  {
    title: "Absences",
    items: [
      { template: "liste absences", needsFill: false },
      { template: "ajoute absence (prénom nom)", example: "ajoute absence Omar Laasri", needsFill: true },
      { template: "ajoute absence (prénom nom) (date)", example: "ajoute absence Omar Laasri 2026-09-15", needsFill: true },
      { template: "ajoute absence (prénom nom) aujourd’hui", example: "ajoute absence Omar Laasri aujourd’hui", needsFill: true },
      { template: "supprime absence #(numéro)", example: "supprime absence #15", needsFill: true },
    ],
  },
  {
    title: "Paiements",
    items: [
      { template: "impayés", needsFill: false },
      { template: "montant (prénom nom) (montant) dh", example: "montant Omar Laasri 2000 dh", needsFill: true },
    ],
  },
  {
    title: "Inscriptions",
    items: [
      { template: "liste inscriptions en attente", needsFill: false },
      { template: "approuve inscription #(numéro)", example: "approuve inscription #8", needsFill: true },
      { template: "refuse inscription #(numéro)", example: "refuse inscription #3", needsFill: true },
    ],
  },
  {
    title: "Documents",
    items: [
      { template: "télécharger bulletin", needsFill: false },
      { template: "télécharger attestation", needsFill: false },
      { template: "télécharger emploi du temps", needsFill: false },
      { template: "télécharger emploi du temps (année) (niveau)", example: "télécharger emploi du temps 2ème année collège", needsFill: true },
      { template: "je veux un bulletin", needsFill: false },
    ],
  },
  {
    title: "Calendrier / personnel / autres",
    items: [
      { template: "liste calendrier", needsFill: false },
      { template: "ajoute un événement au calendrier", needsFill: false },
      { template: "liste personnel", needsFill: false },
      { template: "liste attestations", needsFill: false },
      { template: "stats", needsFill: false },
      { template: "massar", needsFill: false },
      { template: "comment aller à (page)", example: "comment aller à la trésorerie", needsFill: true },
      { template: "où trouver (fonction)", example: "où trouver les absences", needsFill: true },
    ],
  },
]

const PROF_PROMPTS: AgentPromptGroup[] = [
  {
    title: "Mes classes",
    items: [
      { template: "mes classes", needsFill: false },
      { template: "mes élèves", needsFill: false },
      { template: "emploi du temps", needsFill: false },
      { template: "absences", needsFill: false },
    ],
  },
  {
    title: "Saisie",
    items: [
      { template: "ajoute absence (prénom nom)", example: "ajoute absence Omar Laasri", needsFill: true },
      { template: "note (prénom) (note)", example: "note Omar 15", needsFill: true },
      { template: "note (prénom) (note) (matière)", example: "note Omar 15 maths", needsFill: true },
      { template: "ajouter les notes aléatoire", needsFill: false },
    ],
  },
  {
    title: "Documents",
    items: [
      { template: "télécharger bulletin", needsFill: false },
      { template: "télécharger emploi du temps", needsFill: false },
    ],
  },
]

const STUDENT_PROMPTS: AgentPromptGroup[] = [
  {
    title: "Mes infos",
    items: [
      { template: "mes notes", needsFill: false },
      { template: "mes absences", needsFill: false },
      { template: "mon emploi du temps", needsFill: false },
      { template: "emploi du temps aujourd’hui", needsFill: false },
      { template: "mes paiements", needsFill: false },
      { template: "mon profil", needsFill: false },
      { template: "mes attestations", needsFill: false },
    ],
  },
  {
    title: "Documents",
    items: [
      { template: "télécharger bulletin", needsFill: false },
      { template: "télécharger attestation", needsFill: false },
      { template: "génère une attestation", needsFill: false },
      { template: "je veux un bulletin", needsFill: false },
    ],
  },
]

const PARENT_PROMPTS: AgentPromptGroup[] = [
  {
    title: "Mes enfants",
    items: [
      { template: "mes enfants", needsFill: false },
      { template: "notes de l'enfant", needsFill: false },
      { template: "absences", needsFill: false },
      { template: "emploi du temps", needsFill: false },
      { template: "transport", needsFill: false },
      { template: "messages", needsFill: false },
      { template: "télécharger bulletin", needsFill: false },
    ],
  },
  {
    title: "Message à l’école",
    items: [
      {
        template: "objet : (sujet) — message : (texte)",
        example: "objet : Absence — message : Merci de justifier l’absence de lundi",
        needsFill: true,
      },
    ],
  },
]

export const AGENT_PROMPT_CATALOG: Record<AICompanionPortal, AgentPromptGroup[]> = {
  admin: ADMIN_PROMPTS,
  prof: PROF_PROMPTS,
  student: STUDENT_PROMPTS,
  parent: PARENT_PROMPTS,
}

export function insertTextForPrompt(item: AgentPromptItem): string {
  if (item.needsFill) return item.template
  return item.example ?? item.template
}
