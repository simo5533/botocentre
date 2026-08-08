/**
 * Guides pas à pas du panneau admin BotoSchool — source de vérité pour l’assistant IA admin.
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
  | "association_parents"
  | "modules_par_annee"
  | "decisions"
  | "orientation"
  | "attestations"
  | "massar"
  | "calendar"
  | "canteen"
  | "transport"
  | "transport_live"
  | "objets_perdus"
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
      "BotoSchool admin centralise étudiants, classes, absences, bulletins, communication parents et services (transport, cantine, orientation).",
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
    summary: "CRUD étudiants : création, modification, photo, affectation classe, export.",
    steps: [
      "Menu → « Étudiants ».",
      "Filtrez par classe, niveau ou recherche nom/email.",
      "« Nouvel étudiant » : formulaire complet (identité, classe, parents).",
      "Cliquez un élève pour modifier ou supprimer.",
      "Actions groupées : génération de comptes, auto-affectation classes si disponible.",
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
      "Consulter, ajouter et traiter les demandes d’inscription à l’école (page publique ou ajout admin). L’inscription directe dans l’application se fait depuis le Dashboard.",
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
    title: "Classes et emplois du temps",
    menuLabel: "Classes",
    path: "/admin/classes",
    summary: "Créer classes, capacité, emploi du temps, créneaux, professeurs, messages classe.",
    steps: [
      "Menu → « Classes ».",
      "Créez une classe (nom, année, filière, capacité).",
      "Ouvrez une classe → onglet Emploi du temps : ajoutez créneaux (jour, heure, matière, salle, prof).",
      "Génération automatique d’emploi du temps si l’outil est activé.",
      "Messages classe : publiez des infos visibles par les élèves/parents.",
      "Archivage effectif fin d’année depuis la classe ou Paramètres.",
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
      "Filtrez par nom de classe.",
      "Dépliez une classe → détail élève, export Excel ou PDF.",
    ],
    tips: ["L’archivage se lance aussi depuis Paramètres → passage d’année."],
    related: ["classes", "settings"],
  },
  absences: {
    key: "absences",
    title: "Gestion des absences",
    menuLabel: "Gestion des absences",
    path: "/admin/absences",
    summary: "Saisir, justifier et filtrer les absences par classe, date ou élève.",
    steps: [
      "Menu → « Gestion des absences ».",
      "Filtrez par classe, période ou statut justifié.",
      "Saisie depuis un créneau emploi du temps (Classes) ou liste globale selon l’écran.",
      "Marquez justifié / non justifié ; les parents voient le détail dans leur espace.",
    ],
    related: ["classes", "massar", "base_donnees"],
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
    summary: "Consultation et validation des notes par classe pour publication aux élèves/parents.",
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
    related: ["association_parents", "students"],
  },
  association_parents: {
    key: "association_parents",
    title: "Association des parents",
    menuLabel: "Association Parents",
    path: "/admin/association-parents",
    summary: "Membres, réunions, événements de l’association.",
    steps: [
      "Menu → « Association Parents ».",
      "Gérez membres, réunions et événements.",
      "Les parents voient et s’inscrivent depuis /parent/association.",
    ],
    related: ["parent_messages"],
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
  orientation: {
    key: "orientation",
    title: "Orientation & Concours",
    menuLabel: "Orientation & Concours",
    path: "/admin/orientation",
    summary: "Publier concours, réunions, répondre aux questions élèves.",
    steps: [
      "Menu → « Orientation & Concours ».",
      "Créez une annonce (titre, catégorie, dates, pièces jointes).",
      "Gérez réunions d’information et questions ouvertes.",
      "Visible côté élève /parent /prof selon visibilité choisie.",
    ],
    related: ["calendar"],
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
  massar: {
    key: "massar",
    title: "Synchronisation MASSAR",
    menuLabel: "MASSAR",
    path: "/admin/massar",
    summary: "Config API MASSAR et file d’attente sync notes/absences.",
    steps: [
      "Menu → « MASSAR ».",
      "Activez la synchro et renseignez URL API / code établissement.",
      "Consultez la file : en attente, synchronisés, échecs.",
      "Corrigez les élèves sans code Massar depuis Étudiants.",
    ],
    related: ["absences", "bulletin"],
  },
  calendar: {
    key: "calendar",
    title: "Calendrier scolaire",
    menuLabel: "Calendrier",
    path: "/admin/calendar",
    summary: "Événements, vacances, examens visibles sur le portail.",
    steps: [
      "Menu → « Calendrier ».",
      "Ajoutez ou modifiez événements (titre, dates, type).",
      "Les élèves voient le calendrier dans leur section dédiée.",
    ],
    related: ["orientation"],
  },
  canteen: {
    key: "canteen",
    title: "Cantine",
    menuLabel: "Cantine",
    path: "/admin/canteen",
    summary: "Menus, tarifs, réservations cantine.",
    steps: [
      "Menu → « Cantine ».",
      "Publiez menus et tarifs.",
      "Consultez réservations et exports si disponibles.",
    ],
    related: ["students"],
  },
  transport: {
    key: "transport",
    title: "Transport scolaire",
    menuLabel: "Transport",
    path: "/admin/transport",
    summary: "Lignes, bus, groupes, validation demandes élèves.",
    steps: [
      "Menu → « Transport ».",
      "Créez lignes et assignez bus/chauffeurs (Personnel → rôle Chauffeur).",
      "Validez les demandes transport des élèves (adresse, groupe).",
      "Le chauffeur démarre un trajet depuis /driver/transport (GPS bus).",
    ],
    related: ["transport_live", "personnel"],
  },
  transport_live: {
    key: "transport_live",
    title: "Transport en direct",
    menuLabel: "Transport live",
    path: "/admin/transport-live",
    summary: "Suivi temps réel des trajets bus actifs.",
    steps: [
      "Menu → « Transport live ».",
      "Voir trajets en cours, position dernière connue.",
      "Parents/élèves voient la carte si une ligne leur est assignée.",
    ],
    related: ["transport"],
  },
  objets_perdus: {
    key: "objets_perdus",
    title: "Objets perdus",
    menuLabel: "Objets perdus",
    path: "/admin/objets-perdus",
    summary: "Signalements parents/élèves et objets trouvés à l’école.",
    steps: [
      "Menu → « Objets perdus ».",
      "Filtrez par type (perdu/trouvé) et statut.",
      "Enregistrez un objet trouvé avec photo.",
      "Marquez restitué ou archivé quand résolu.",
    ],
    related: ["students"],
  },
  personnel: {
    key: "personnel",
    title: "Personnel (admin uniquement)",
    menuLabel: "Personnel",
    path: "/admin/personnel",
    summary: "Comptes professeurs, secrétaires, chauffeurs, admins.",
    steps: [
      "Menu → « Personnel » (super admin).",
      "Créez un compte : Prof → /prof/login, Secrétaire → /secretaire/login, Chauffeur → /driver/login.",
      "Assignez modules/classes au professeur via emploi du temps.",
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
    title: "Paramètres établissement",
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
      "Posez une question : « Comment créer une classe ? », « Où valider une attestation ? ».",
      "L’IA répond avec étapes numérotées et liens de menu.",
    ],
    tips: [
      "Exemples : « Liste des rubriques admin », « Comment fonctionne le transport ? », « Différence secrétariat et admin ».",
    ],
    related: ["dashboard", "overview"],
  },
}

export const ADMIN_PORTAL_SITE_REFERENCE_FR = `
PANNEAU ADMIN BotoSchool — menu latéral actuel :
- Dashboard IA : /admin/dashboard (KPI + assistant guide)
- Élèves : /admin/students
- Demandes d'inscription : /admin/inscriptions (admission école uniquement)
- Inscription dans l'application : /admin/inscription-application (création directe de compte depuis le Dashboard)
- Classes : /admin/classes
- Archives effectifs : /admin/archives
- Gestion des absences : /admin/absences
- Base de données : /admin/base-donnees (extraction bulletin PDF → Excel)
- Bulletin : /admin/bulletin
- Trésorerie : /admin/payments
- Communication & rapports : /admin/parent-messages
- Association Parents : /admin/association-parents
- Modules par année : /admin/modules-par-annee
- Décisions : /admin/decisions
- Orientation & Concours : /admin/orientation
- Attestations : /admin/attestations
- MASSAR : /admin/massar
- Calendrier : /admin/calendar
- Cantine : /admin/canteen
- Transport : /admin/transport
- Transport live : /admin/transport-live
- Objets perdus : /admin/objets-perdus
- Personnel : /admin/personnel (admin complet)
- Knowledge Base : /admin/kb
- Audit Logs : /admin/audit-logs (admin complet)
- Paramètres : /admin/settings (admin complet)
- Mobile : menu ☰ en haut à gauche
- Secrétariat (SCOLARITE) : même menu sauf Personnel, Paramètres, Audit logs
`.trim()

export const ADMIN_ASSISTANT_ALIGNMENT_RULES_FR = `
🌐 GUIDE PANNEAU ADMIN (PRIORITÉ)
- Quand l'admin demande « comment faire », « où cliquer », « c'est où », « à quoi sert » :
  1. Appelle **explainAdminFeature** avec la bonne rubrique.
  2. Réponds en **étapes numérotées** : Menu → action → résultat.
  3. Indique le **libellé exact du menu** et le chemin /admin/...
  4. Termine par une **prochaine action concrète**.
- **getAdminPortalOverview** : première visite ou « comment marche BotoSchool admin ».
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
    { keys: ["classe", "emploi du temps", "créneau", "creneau", "planning"], feature: "classes" },
    { keys: ["archive", "effectif archiv"], feature: "archives" },
    { keys: ["absence", "justifier"], feature: "absences" },
    { keys: ["base de données", "base donnees", "pdf excel", "pdf.co", "ocr bulletin", "extraire excel"], feature: "base_donnees" },
    { keys: ["bulletin", "note", "moyenne"], feature: "bulletin" },
    { keys: ["paiement", "scolarité", "scolarite", "tresorerie", "trésorerie"], feature: "payments" },
    { keys: ["message parent", "communication", "rapport parent"], feature: "parent_messages" },
    { keys: ["association"], feature: "association_parents" },
    { keys: ["module", "matière", "matiere"], feature: "modules_par_annee" },
    { keys: ["décision", "decision", "passage"], feature: "decisions" },
    { keys: ["orientation", "concours", "réunion"], feature: "orientation" },
    { keys: ["attestation", "certificat"], feature: "attestations" },
    { keys: ["massar"], feature: "massar" },
    { keys: ["calendrier", "événement", "evenement"], feature: "calendar" },
    { keys: ["cantine", "menu", "repas"], feature: "canteen" },
    { keys: ["transport live", "temps réel", "gps", "bus en direct"], feature: "transport_live" },
    { keys: ["transport", "chauffeur", "ligne", "navette"], feature: "transport" },
    { keys: ["objet", "perdu", "trouvé"], feature: "objets_perdus" },
    { keys: ["personnel", "professeur", "prof", "secrétaire", "secretaire", "chauffeur", "compte"], feature: "personnel" },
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
