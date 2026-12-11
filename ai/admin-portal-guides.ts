/**
 * Guides pas à pas du panneau admin — cours de soutien. Source de vérité pour l’agent IA admin.
 */

export type AdminFeatureKey =
  | "overview"
  | "dashboard"
  | "students"
  | "inscriptions"
  | "classes"
  | "archives"
  | "absences"
  | "base_donnees"
  | "bulletin"
  | "payments"
  | "parent_messages"
  | "modules_par_annee"
  | "matieres"
  | "decisions"
  | "attestations"
  | "calendar"
  | "personnel"
  | "kb"
  | "audit_logs"
  | "settings"
  | "assistant"

export interface AdminFeatureGuide {
  key: AdminFeatureKey
  title: string
  menuLabel: string
  path: string
  summary: string
  steps: string[]
  tips?: string[]
  related?: AdminFeatureKey[]
}

export const ADMIN_FEATURE_GUIDES: Record<AdminFeatureKey, AdminFeatureGuide> = {
  overview: {
    key: "overview",
    title: "Vue d'ensemble du panneau admin",
    menuLabel: "Accueil admin",
    path: "/admin/dashboard",
    summary:
      "L'administration des cours de soutien centralise élèves, groupes, absences, bulletins, paiements et communication. L'agent IA reste disponible.",
    steps: [
      "Connectez-vous sur /admin/login (ou /secretaire/login pour un compte secrétariat).",
      "Le menu latéral (☰ sur mobile) liste toutes les rubriques.",
      "Le Tableau de bord IA (/admin/dashboard) résume les KPI et l’assistant guide.",
      "Utilisez les filtres glass sur les pages listes (étudiants, absences, etc.).",
      "Les comptes SCOLARITE (secrétariat) n’accèdent pas à Personnel, Paramètres ni Audit logs.",
    ],
    tips: ["Demandez à l’assistant : « Comment ajouter un étudiant ? » ou « Où gérer les absences ? »"],
    related: ["dashboard", "students", "settings"],
  },
  dashboard: {
    key: "dashboard",
    title: "Tableau de bord IA",
    menuLabel: "Dashboard",
    path: "/admin/dashboard",
    summary: "Résumé KPI (étudiants, attestations, en attente) et assistant IA pour guider les nouveaux admins.",
    steps: [
      "Menu → « Dashboard » ou /admin/dashboard.",
      "Consultez les cartes KPI : Étudiants, Attestations, En attente.",
      "Cliquez une carte pour ouvrir la rubrique correspondante.",
      "Utilisez l’assistant IA en haut : posez vos questions sur le fonctionnement du site.",
    ],
    related: ["students", "attestations", "assistant"],
  },
  students: {
    key: "students",
    title: "Gestion des étudiants",
    menuLabel: "Étudiants",
    path: "/admin/students",
    summary: "CRUD étudiants : création, modification, photo, affectation groupe, export.",
    steps: [
      "Menu → « Étudiants ».",
      "Filtrez par année, niveau ou recherche nom/email.",
      "« Nouvel étudiant » : formulaire complet (identité, année, parents).",
      "Cliquez un élève pour modifier ou supprimer.",
      "Actions groupées : génération de comptes, auto-affectation groupes si disponible.",
    ],
    tips: ["Liez l’email parent pour l’espace parent automatique."],
    related: ["classes", "inscriptions", "attestations"],
  },
  inscriptions: {
    key: "inscriptions",
    title: "Demandes d'inscription",
    menuLabel: "Demandes d'inscription",
    path: "/admin/inscriptions",
    summary:
      "Consulter, ajouter et traiter les demandes d’inscription aux cours de soutien (page publique ou ajout admin). L’inscription directe dans l’application se fait depuis le Dashboard.",
    steps: [
      "Menu → « Demandes d'inscription ».",
      "Liste des demandes scolaires en attente avec détail dossier.",
      "Ajoutez une demande via « Ajouter une demande » si besoin.",
      "Validez ou refusez ; l’acceptation crée le compte élève.",
      "Pour créer un compte sans demande : Dashboard → « Inscription dans l'application ».",
    ],
    related: ["students", "classes", "dashboard"],
  },
  classes: {
    key: "classes",
    title: "Groupes et emplois du temps",
    menuLabel: "Groupes de cours",
    path: "/admin/classes",
    summary: "Créer des groupes, capacité, emploi du temps, créneaux, professeurs, messages de groupe.",
    steps: [
      "Menu → « Groupes de cours ».",
      "Créez un groupe (nom, année, filière, capacité).",
      "Ouvrez un groupe → onglet Emploi du temps : ajoutez créneaux (jour, heure, matière, salle, prof).",
      "Génération automatique d’emploi du temps si l’outil est activé.",
      "Messages de groupe : publiez des infos visibles par les élèves/parents.",
      "Archivage effectif fin d’année depuis le groupe ou Paramètres.",
    ],
    related: ["students", "absences", "personnel"],
  },
  archives: {
    key: "archives",
    title: "Archives des effectifs",
    menuLabel: "Archives effectifs",
    path: "/admin/archives",
    summary: "Consulter effectifs archivés par année scolaire (PDF/Excel).",
    steps: [
      "Menu → « Archives effectifs ».",
      "Saisissez l’année scolaire (ex. 2024-2025) puis « Charger les archives ».",
      "Filtrez par nom de groupe.",
      "Dépliez un groupe → détail élève, export Excel ou PDF.",
    ],
    tips: ["L’archivage se lance aussi depuis Paramètres → passage d’année."],
    related: ["classes", "settings"],
  },
  absences: {
    key: "absences",
    title: "Gestion des absences",
    menuLabel: "Gestion des absences",
    path: "/admin/absences",
    summary: "Saisir, justifier et filtrer les absences par groupe, date ou élève.",
    steps: [
      "Menu → « Gestion des absences ».",
      "Filtrez par groupe, période ou statut justifié.",
      "Saisie depuis un créneau emploi du temps (Groupes de cours) ou liste globale selon l’écran.",
      "Marquez justifié / non justifié ; les parents voient le détail dans leur espace.",
    ],
    related: ["classes", "base_donnees"],
  },
  base_donnees: {
    key: "base_donnees",
    title: "Base de données",
    menuLabel: "Base de données",
    path: "/admin/base-donnees",
    summary:
      "Extraction OCR d’un bulletin scanné (PDF → Excel) via pdf.co et OpenAI, sans import automatique des notes.",
    steps: [
      "Menu → « Base de données ».",
      "Téléversez un PDF de bulletin scanné.",
      "Cliquez sur « Extraire en Excel » et téléchargez le fichier .xlsx.",
      "Vérifiez PDF_CO_API_KEY et OPENAI_API_KEY si l’extraction échoue.",
    ],
    related: ["bulletin", "absences"],
  },
  bulletin: {
    key: "bulletin",
    title: "Bulletins et notes",
    menuLabel: "Bulletin",
    path: "/admin/bulletin",
    summary: "Consultation et validation des notes par groupe pour publication aux élèves/parents.",
    steps: [
      "Menu → « Bulletin ».",
      "Filtrez niveau, année et section, puis consultez les notes.",
      "Validez le bulletin avant publication.",
      "L’extraction PDF → Excel se fait dans « Base de données ».",
      "Les élèves consultent dans « Mes notes » ; parents dans leur dashboard.",
    ],
    related: ["students", "decisions", "base_donnees"],
  },
  payments: {
    key: "payments",
    title: "Trésorerie scolarité",
    menuLabel: "Trésorerie",
    path: "/admin/payments",
    summary: "Suivi mensuel des paiements et historique.",
    steps: [
      "Menu → « Trésorerie ».",
      "Sélectionnez le mois et consultez l’état par élève.",
      "Export ou marquage selon les options disponibles.",
    ],
    related: ["students"],
  },
  parent_messages: {
    key: "parent_messages",
    title: "Communication & rapports parents",
    menuLabel: "Communication & rapports",
    path: "/admin/parent-messages",
    summary: "Messages reçus des parents et rapports professeur → parents.",
    steps: [
      "Menu → « Communication & rapports ».",
      "Consultez les messages parents (objet, enfant concerné).",
      "Répondez par email ou workflow interne selon configuration.",
    ],
    related: ["students"],
  },
  modules_par_annee: {
    key: "modules_par_annee",
    title: "Modules par année",
    menuLabel: "Modules par année",
    path: "/admin/modules-par-annee",
    summary: "Configurer les matières/modules par niveau et année scolaire.",
    steps: [
      "Menu → « Modules par année ».",
      "Associez modules aux niveaux pour bulletins et emplois du temps.",
    ],
    related: ["classes", "bulletin"],
  },
  matieres: {
    key: "matieres",
    title: "Catalogue des matières",
    menuLabel: "Catalogue des matières",
    path: "/admin/matieres",
    summary: "Matières proposées selon l'année et la filière, tarifs, groupes et inscriptions séparées.",
    steps: [
      "Menu → « Catalogue des matières ».",
      "Ajoutez ou archivez une matière, cochez les années concernées et saisissez le tarif de la période.",
      "Affectez les professeurs compétents et les groupes.",
      "Inscrivez un élève à une matière : les autres matières ne sont pas ajoutées.",
    ],
    related: ["classes", "payments", "modules_par_annee"],
  },
  decisions: {
    key: "decisions",
    title: "Décisions de passage / orientation interne",
    menuLabel: "Décisions",
    path: "/admin/decisions",
    summary: "Calcul et application des décisions de fin d’année.",
    steps: [
      "Menu → « Décisions ».",
      "Lancez le calcul selon les règles configurées.",
      "Validez puis appliquez ; les élèves voient leur choix/statut.",
    ],
    related: ["bulletin", "students"],
  },
  attestations: {
    key: "attestations",
    title: "Attestations",
    menuLabel: "Attestations",
    path: "/admin/attestations",
    summary: "Traiter demandes d’attestations des élèves (PDF, statuts).",
    steps: [
      "Menu → « Attestations ».",
      "Filtrez En cours / Terminées.",
      "Ouvrez une demande → générez ou validez le PDF.",
      "L’élève télécharge depuis son espace ; QR de vérification sur /verify/attestation.",
    ],
    related: ["students", "dashboard"],
  },
  calendar: {
    key: "calendar",
    title: "Calendrier scolaire",
    menuLabel: "Calendrier",
    path: "/admin/calendar",
    summary: "Séances, évaluations et événements des cours de soutien.",
    steps: [
      "Menu → « Calendrier ».",
      "Ajoutez ou modifiez événements (titre, dates, type).",
      "Les élèves voient le calendrier dans leur section dédiée.",
    ],
    related: ["classes"],
  },
  personnel: {
    key: "personnel",
    title: "Personnel (admin uniquement)",
    menuLabel: "Personnel",
    path: "/admin/personnel",
    summary: "Comptes professeurs, secrétariat et administration.",
    steps: [
      "Menu → « Personnel » (super admin).",
      "Créez un compte : professeur → /prof/login, secrétariat → /secretaire/login.",
      "Assignez modules et groupes au professeur via emploi du temps.",
    ],
    tips: ["Réservé aux rôles admin complets, pas au secrétariat."],
    related: ["settings", "classes"],
  },
  kb: {
    key: "kb",
    title: "Knowledge Base (RAG)",
    menuLabel: "Knowledge Base",
    path: "/admin/kb",
    summary: "Documents pour enrichir l’assistant IA élève (ingestion RAG).",
    steps: [
      "Menu → « Knowledge Base ».",
      "Ajoutez ou importez documents (procédures, règlement).",
      "L’assistant élève s’appuie sur ces extraits en plus des guides.",
    ],
    related: ["assistant"],
  },
  audit_logs: {
    key: "audit_logs",
    title: "Journal d'audit",
    menuLabel: "Audit Logs",
    path: "/admin/audit-logs",
    summary: "Traçabilité des actions sensibles (super admin).",
    steps: [
      "Menu → « Audit Logs ».",
      "Filtrez par date, utilisateur ou type d’action.",
    ],
    related: ["settings"],
  },
  settings: {
    key: "settings",
    title: "Paramètres du centre",
    menuLabel: "Paramètres",
    path: "/admin/settings",
    summary: "Année scolaire, archivage, réseaux sociaux, profil admin.",
    steps: [
      "Menu → « Paramètres » (super admin).",
      "Année scolaire courante et passage d’année / archivage.",
      "Liens réseaux sociaux affichés sur les pages de connexion.",
      "Profil et déconnexion.",
    ],
    related: ["archives", "personnel"],
  },
  assistant: {
    key: "assistant",
    title: "Assistant IA admin (guide)",
    menuLabel: "Assistant sur le dashboard",
    path: "/admin/dashboard",
    summary: "Chat IA pour apprendre à utiliser le panneau admin, comme une démo interactive.",
    steps: [
      "Allez sur /admin/dashboard.",
      "Cliquez « Guide admin » sur la carte Assistant IA.",
      "Posez une question : « Comment créer un groupe ? », « Où valider une attestation ? ».",
      "L’IA répond avec étapes numérotées et liens de menu.",
    ],
    tips: [
      "Exemples : « Liste des rubriques admin », « Comment créer un groupe ? », « Différence secrétariat et admin ».",
    ],
    related: ["dashboard", "overview"],
  },
}

export const ADMIN_PORTAL_SITE_REFERENCE_FR = `
ADMINISTRATION — cours de soutien BotoSchool :
- Agent IA : /admin/agent
- Dashboard : /admin/dashboard
- Élèves : /admin/students
- Inscriptions aux cours : /admin/inscriptions
- Groupes de cours : /admin/classes
- Archives effectifs : /admin/archives
- Gestion des absences : /admin/absences
- Base de données : /admin/base-donnees
- Bulletin : /admin/bulletin
- Paiements : /admin/payments
- Communication & rapports : /admin/parent-messages
- Matières : /admin/modules-par-annee
- Catalogue des matières : /admin/matieres
- Décisions : /admin/decisions
- Attestations : /admin/attestations
- Calendrier : /admin/calendar
- Personnel : /admin/personnel (admin complet)
- Knowledge Base : /admin/kb
- Audit Logs : /admin/audit-logs (admin complet)
- Paramètres : /admin/settings (admin complet)
- Mobile : bouton Menu
- Secrétariat : même menu sauf Personnel, Paramètres, Audit logs
- Retiré du menu : cantine, transport, objets perdus, galerie, orientation, association parents, MASSAR, garde déjeuner
`.trim()

export const ADMIN_ASSISTANT_ALIGNMENT_RULES_FR = `
🌐 GUIDE PANNEAU ADMIN (PRIORITÉ)
- Quand l'admin demande « comment faire », « où cliquer », « c'est où », « à quoi sert » :
  1. Appelle **explainAdminFeature** avec la bonne rubrique.
  2. Réponds en **étapes numérotées** : Menu → action → résultat.
  3. Indique le **libellé exact du menu** et le chemin /admin/...
  4. Termine par une **prochaine action concrète**.
- **getAdminPortalOverview** : première visite ou « comment marche l'administration des cours de soutien ».
- **listAdminSections** : lister toutes les rubriques.
- **getAdminStatsSummary** : chiffres du dashboard si demandé.
- Ne invente pas de boutons absents du guide.
- Ton : formateur bienveillant pour **nouveaux administrateurs** ; emojis discrets (📍 ✅ 💡).
`.trim()

export function resolveAdminFeatureKey(query: string): AdminFeatureKey | null {
  const q = query.toLowerCase()
  const rules: Array<{ keys: string[]; feature: AdminFeatureKey }> = [
    { keys: ["tableau de bord", "dashboard", "kpi", "accueil admin"], feature: "dashboard" },
    { keys: ["étudiant", "eleve", "élève", "inscrit", "créer un élève"], feature: "students" },
    { keys: ["inscription", "demande d'inscription"], feature: "inscriptions" },
    { keys: ["classe", "groupe", "emploi du temps", "créneau", "creneau", "planning"], feature: "classes" },
    { keys: ["archive", "effectif archiv"], feature: "archives" },
    { keys: ["absence", "justifier"], feature: "absences" },
    { keys: ["base de données", "base donnees", "pdf excel", "pdf.co", "ocr bulletin", "extraire excel"], feature: "base_donnees" },
    { keys: ["bulletin", "note", "moyenne"], feature: "bulletin" },
    { keys: ["paiement", "scolarité", "scolarite", "tresorerie", "trésorerie"], feature: "payments" },
    { keys: ["message parent", "communication", "rapport parent"], feature: "parent_messages" },
    { keys: ["module", "matière", "matiere"], feature: "modules_par_annee" },
    { keys: ["décision", "decision", "passage"], feature: "decisions" },
    { keys: ["attestation", "certificat"], feature: "attestations" },
    { keys: ["calendrier", "événement", "evenement"], feature: "calendar" },
    { keys: ["personnel", "professeur", "prof", "secrétaire", "secretaire", "compte"], feature: "personnel" },
    { keys: ["knowledge", "kb", "rag", "document"], feature: "kb" },
    { keys: ["audit", "journal", "log"], feature: "audit_logs" },
    { keys: ["paramètre", "parametre", "année scolaire", "archivage"], feature: "settings" },
    { keys: ["assistant", "ia", "bot", "guide", "aide", "comment utiliser"], feature: "assistant" },
    { keys: ["portail admin", "panneau", "comment ça marche", "nouveau admin", "première visite"], feature: "overview" },
  ]
  for (const { keys, feature } of rules) {
    if (keys.some((k) => q.includes(k))) return feature
  }
  return null
}

export function getAdminGuideForFeature(feature: AdminFeatureKey): AdminFeatureGuide {
  return ADMIN_FEATURE_GUIDES[feature]
}

export function formatAdminGuideForAssistant(guide: AdminFeatureGuide): string {
  const lines = [
    `## ${guide.title}`,
    `Menu : ${guide.menuLabel}`,
    `Chemin : ${guide.path}`,
    "",
    guide.summary,
    "",
    "### Étapes",
    ...guide.steps.map((s, i) => `${i + 1}. ${s}`),
  ]
  if (guide.tips?.length) {
    lines.push("", "### Astuces", ...guide.tips.map((t) => `- ${t}`))
  }
  if (guide.related?.length) {
    lines.push("", `Rubriques liées : ${guide.related.join(", ")}`)
  }
  return lines.filter(Boolean).join("\n")
}

export function getAdminPortalOverviewText(): string {
  return [
    "# BotoSchool — Panneau d'administration",
    "",
    ADMIN_PORTAL_SITE_REFERENCE_FR,
    "",
    "L'assistant admin vous guide pas à pas. Demandez une rubrique précise ou « liste des sections ».",
  ].join("\n")
}

export function listAdminSectionsText(): string {
  return Object.values(ADMIN_FEATURE_GUIDES)
    .filter((g) => g.key !== "overview" && g.key !== "assistant")
    .map((g) => `- **${g.menuLabel}** (${g.path}) — ${g.summary}`)
    .join("\n")
}
