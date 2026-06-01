/**
 * Guides pas à pas du portail élève BoToSchool — source de vérité pour l’assistant IA.
 * Mettre à jour quand le menu ou les parcours changent.
 */

export type PortalFeatureKey =
  | "overview"
  | "attestations"
  | "absences"
  | "notes"
  | "documents"
  | "inscriptions"
  | "calendar"
  | "class_messages"
  | "orientation"
  | "canteen"
  | "transport"
  | "objets_perdus"
  | "support"
  | "assistant"
  | "settings"
  | "login"

export interface PortalFeatureGuide {
  key: PortalFeatureKey
  title: string
  menuLabel: string
  path?: string
  summary: string
  steps: string[]
  tips?: string[]
  related?: string[]
}

export const PORTAL_FEATURE_GUIDES: Record<PortalFeatureKey, PortalFeatureGuide> = {
  overview: {
    key: "overview",
    title: "Tableau de bord",
    menuLabel: "Tableau de bord / Vue d'ensemble",
    path: "/dashboard",
    summary:
      "Page d'accueil après connexion : vue d'ensemble, statistiques, actions rapides et accès à l'assistant.",
    steps: [
      "Connectez-vous sur la page Connexion avec votre email et mot de passe étudiant.",
      "Vous arrivez sur le tableau de bord (menu « Tableau de bord » ou URL /dashboard).",
      "Consultez les cartes KPI et « Actions rapides » pour aller vers attestations, notes, absences, etc.",
      "Le widget ou la section Assistant en bas de page permet de poser des questions à l'IA scolarité.",
      "Sur mobile : ouvrez le menu ☰ en haut à gauche pour changer de section.",
    ],
    tips: [
      "Utilisez Ctrl+K (ou la barre de recherche) si elle est visible pour naviguer plus vite.",
    ],
    related: ["assistant", "attestations", "notes"],
  },
  attestations: {
    key: "attestations",
    title: "Attestations",
    menuLabel: "Attestations",
    path: "/dashboard?section=attestations",
    summary: "Demander et télécharger des attestations (scolarité, etc.).",
    steps: [
      "Menu de gauche (ou ☰ sur mobile) → « Attestations ».",
      "Cliquez sur le bouton pour créer une nouvelle demande si disponible.",
      "Attendez le statut « En cours » puis « Terminée ».",
      "Quand c'est prêt, utilisez « Télécharger » pour récupérer le PDF.",
      "Vous pouvez aussi me demander de créer une demande si l'assistant le propose.",
    ],
    tips: ["Vérifiez vos emails si l'établissement envoie une notification."],
    related: ["documents", "overview"],
  },
  absences: {
    key: "absences",
    title: "Absences",
    menuLabel: "Absences",
    path: "/dashboard?section=absences",
    summary: "Voir vos absences par cours, dates et statut justifié / non justifié.",
    steps: [
      "Menu → « Absences ».",
      "La liste affiche date, matière, créneau et si l'absence est justifiée.",
      "Pour une justification : suivez la procédure de l'établissement (souvent document + dépôt auprès de la vie scolaire).",
      "En cas d'erreur sur une absence, contactez la scolarité via « Support » ou l'école.",
    ],
    related: ["calendar", "class_messages"],
  },
  notes: {
    key: "notes",
    title: "Mes notes",
    menuLabel: "Mes notes",
    path: "/dashboard?section=notes",
    summary: "Consulter vos notes validées et moyennes par module.",
    steps: [
      "Menu → « Mes notes ».",
      "Les notes affichées sont celles publiées par l'administration (bulletin validé).",
      "Consultez la moyenne par module si elle est affichée.",
      "Pour contester une note : utilisez « Support » ou le canal indiqué par l'établissement.",
    ],
    related: ["documents", "attestations"],
  },
  documents: {
    key: "documents",
    title: "Documents",
    menuLabel: "Documents",
    path: "/dashboard?section=documents",
    summary: "Accéder aux documents mis à disposition par l'école.",
    steps: [
      "Menu → « Documents ».",
      "Parcourez la liste ou les dossiers proposés.",
      "Téléchargez les fichiers dont vous avez besoin.",
    ],
    related: ["attestations", "notes"],
  },
  inscriptions: {
    key: "inscriptions",
    title: "Inscriptions",
    menuLabel: "Inscriptions",
    path: "/dashboard?section=inscriptions",
    summary: "Suivi des démarches d'inscription ou réinscription sur le portail.",
    steps: [
      "Menu → « Inscriptions ».",
      "Suivez l'état de votre dossier si une demande est en cours.",
      "Pour une première inscription publique : page /inscription (hors compte connecté).",
    ],
    related: ["overview", "documents"],
  },
  calendar: {
    key: "calendar",
    title: "Calendrier",
    menuLabel: "Calendrier",
    path: "/dashboard?section=calendar",
    summary: "Calendrier scolaire : examens, vacances, événements.",
    steps: [
      "Menu → « Calendrier ».",
      "Naviguez par mois pour voir les dates importantes.",
    ],
    related: ["absences", "class_messages"],
  },
  class_messages: {
    key: "class_messages",
    title: "Messages de la classe",
    menuLabel: "Messages de la classe",
    path: "/dashboard?section=class",
    summary: "Messages publiés pour votre classe (enseignants, administration).",
    steps: [
      "Menu → « Messages de la classe ».",
      "Lisez les annonces récentes ; l'ordre est généralement du plus récent au plus ancien.",
    ],
    related: ["orientation", "support"],
  },
  orientation: {
    key: "orientation",
    title: "Orientation & Concours",
    menuLabel: "Orientation & Concours",
    path: "/dashboard/orientation",
    summary: "Annonces concours, inscriptions, réunions ; signaler « Je n'ai pas compris ».",
    steps: [
      "Menu → « Orientation & Concours » (ou lien direct /dashboard/orientation).",
      "Filtrez par catégorie si proposé.",
      "Ouvrez une annonce pour le détail, pièces jointes et lien externe.",
      "« Mes demandes » : suivi de vos questions et réunions.",
      "Bouton « Je n'ai pas compris » : demande d'aide sur une annonce précise.",
    ],
    related: ["class_messages", "support"],
  },
  canteen: {
    key: "canteen",
    title: "Cantine",
    menuLabel: "Cantine",
    path: "/dashboard?section=canteen",
    summary: "Menus de la cantine scolaire.",
    steps: ["Menu → « Cantine ».", "Consultez le menu de la semaine affiché."],
    related: ["overview"],
  },
  transport: {
    key: "transport",
    title: "Transport scolaire",
    menuLabel: "Transport",
    path: "/dashboard/transport",
    summary: "Suivi du bus scolaire en temps réel (si votre établissement l'active).",
    steps: [
      "Menu → « Transport » (page /dashboard/transport).",
      "Si un trajet est en cours, la carte affiche la position du bus.",
      "Votre position personnelle n'est jamais collectée.",
    ],
    related: ["overview"],
  },
  objets_perdus: {
    key: "objets_perdus",
    title: "Objets perdus",
    menuLabel: "Objets perdus",
    path: "/dashboard/objets-perdus",
    summary: "Signaler ou consulter les objets perdus / trouvés.",
    steps: [
      "Menu → « Objets perdus ».",
      "Consultez la liste ou créez un signalement selon les options affichées.",
    ],
    related: ["support"],
  },
  support: {
    key: "support",
    title: "Support",
    menuLabel: "Support",
    path: "/dashboard?section=support",
    summary: "Contacter le service scolarité ou obtenir de l'aide administrative.",
    steps: [
      "Menu → « Support ».",
      "Décrivez votre demande (problème technique, document, note, etc.).",
      "Conservez une copie de votre message si un accusé est affiché.",
    ],
    related: ["assistant", "attestations"],
  },
  assistant: {
    key: "assistant",
    title: "Assistant IA scolarité",
    menuLabel: "Assistant (chat)",
    path: "/dashboard",
    summary:
      "Chat intelligent : procédures, navigation du site, attestations, FAQ. C'est moi.",
    steps: [
      "Depuis le tableau de bord, utilisez la zone de chat « Assistant ».",
      "Posez votre question en français (même avec des fautes).",
      "Cliquez sur une suggestion rapide ou tapez puis Envoyez.",
      "Micro : dictée vocale si votre navigateur le permet.",
    ],
    tips: [
      "Exemples : « Comment télécharger mon attestation ? », « Où voir mes absences ? », « Comment marche Orientation ? »",
    ],
    related: ["overview", "support"],
  },
  settings: {
    key: "settings",
    title: "Paramètres / Apparence",
    menuLabel: "Paramètres",
    path: "/settings/appearance",
    summary: "Préférences d'affichage et thème.",
    steps: [
      "Profil / menu utilisateur en haut à droite → Paramètres ou /settings/appearance.",
      "Ajustez les options proposées puis enregistrez.",
    ],
    related: ["overview"],
  },
  login: {
    key: "login",
    title: "Connexion",
    menuLabel: "Connexion",
    path: "/login",
    summary: "Se connecter au portail élève.",
    steps: [
      "Allez sur /login.",
      "Cochez « Étudiant » (ou le type de compte approprié).",
      "Entrez email et mot de passe fournis par l'établissement.",
      "En cas d'oubli de mot de passe : contactez la scolarité (pas de réinitialisation automatique sauf si l'école l'a activée).",
    ],
    related: ["overview"],
  },
}

/** Texte injecté dans le prompt système (résumé navigation). */
export const STUDENT_PORTAL_SITE_REFERENCE_FR = `
PORTAIL ÉLÈVE BoToSchool — navigation actuelle :
- Tableau de bord : /dashboard (accueil, KPI, assistant chat)
- Mes notes : menu « Mes notes » ou /dashboard?section=notes
- Absences : menu « Absences » ou /dashboard?section=absences
- Calendrier : /dashboard?section=calendar
- Orientation & Concours : /dashboard/orientation (+ détail, « Mes demandes »)
- Attestations : /dashboard?section=attestations
- Documents : /dashboard?section=documents
- Inscriptions : /dashboard?section=inscriptions
- Messages de la classe : /dashboard?section=class
- Cantine : /dashboard?section=canteen
- Transport : /dashboard/transport (carte bus temps réel)
- Objets perdus : /dashboard/objets-perdus
- Support : /dashboard?section=support
- Paramètres : /settings/appearance
- Connexion : /login (type de compte Étudiant)
- Mobile : menu ☰ en haut à gauche pour la navigation
`.trim()

export const ASSISTANT_SITE_ALIGNMENT_RULES_FR = `
🌐 EXPLIQUER COMMENT LE SITE FONCTIONNE (PRIORITÉ ÉLÈVE)
- Quand l'élève demande « comment faire », « où cliquer », « comment ça marche », « c'est où » :
  1. Appelle l'outil **explainPortalFeature** avec la bonne rubrique (attestations, notes, orientation, etc.).
  2. Réponds avec des **étapes numérotées** : Menu → action → résultat attendu.
  3. Indique le **nom exact du menu** et l'URL si utile (/dashboard/...).
  4. Termine par « Prochaine étape » : une action concrète à faire maintenant.
- Ne invente pas de boutons : utilise les libellés du guide ou « section X du menu ».
- Pour les données personnelles (notes, absences, attestations en cours), utilise les outils **getStudentAbsencesSummary**, **getStudentGradesSummary**, **getAttestationStatus** quand pertinent.
- **getPortalOverview** : pour « comment utiliser BoToSchool » ou première visite.
- Ton : pédagogue, comme un collègue qui montre l'écran ; phrases courtes ; emojis discrets (📍 ✅ 💡).
- RAG / FAQ : complète avec les extraits documentaires si fournis ; le guide portail prime pour la navigation UI.
`.trim()

export function resolvePortalFeatureKey(query: string): PortalFeatureKey | null {
  const q = query.toLowerCase()
  const rules: Array<{ keys: string[]; feature: PortalFeatureKey }> = [
    { keys: ["attestation", "certificat", "scolarité"], feature: "attestations" },
    { keys: ["absence", "justifier", "justificatif"], feature: "absences" },
    { keys: ["note", "bulletin", "moyenne", "relevé"], feature: "notes" },
    { keys: ["document"], feature: "documents" },
    { keys: ["inscription", "réinscription", "reinscription"], feature: "inscriptions" },
    { keys: ["calendrier", "planning", "examen", "vacance"], feature: "calendar" },
    { keys: ["message", "classe", "prof"], feature: "class_messages" },
    { keys: ["orientation", "concours", "réunion", "reunion"], feature: "orientation" },
    { keys: ["cantine", "menu", "repas"], feature: "canteen" },
    { keys: ["transport", "bus", "chauffeur"], feature: "transport" },
    { keys: ["objet", "perdu", "trouvé"], feature: "objets_perdus" },
    { keys: ["support", "scolarité", "contacter", "aide admin"], feature: "support" },
    { keys: ["assistant", "chat", "bot", "ia"], feature: "assistant" },
    { keys: ["paramètre", "apparence", "thème", "theme"], feature: "settings" },
    { keys: ["connexion", "login", "mot de passe", "connecter"], feature: "login" },
    { keys: ["tableau de bord", "accueil", "dashboard", "vue d'ensemble"], feature: "overview" },
    { keys: ["portail", "site", "comment ça marche", "comment ca marche", "utiliser"], feature: "overview" },
  ]
  for (const { keys, feature } of rules) {
    if (keys.some((k) => q.includes(k))) return feature
  }
  return null
}

export function getPortalGuideForFeature(feature: PortalFeatureKey): PortalFeatureGuide {
  return PORTAL_FEATURE_GUIDES[feature]
}

export function formatGuideForAssistant(guide: PortalFeatureGuide): string {
  const lines = [
    `## ${guide.title}`,
    `Menu : ${guide.menuLabel}`,
    guide.path ? `Chemin : ${guide.path}` : "",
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
    lines.push("", "### Voir aussi", ...guide.related.map((r) => `- ${PORTAL_FEATURE_GUIDES[r]?.menuLabel ?? r}`))
  }
  return lines.filter(Boolean).join("\n")
}

export function getPortalOverviewText(): string {
  return [
    "# BoToSchool — Comment fonctionne le portail élève",
    "",
    "1. **Connexion** : /login avec compte Étudiant.",
    "2. **Tableau de bord** : point central ; menu latéral (ou ☰ mobile).",
    "3. **Services** : notes, absences, attestations, orientation, transport, cantine, etc. — chaque entrée du menu ouvre une section.",
    "4. **Assistant IA** : sur le tableau de bord ; posez vos questions sur les procédures et la navigation.",
    "5. **Notifications** : cloche en haut si activée — bulletins, messages, absences.",
    "",
    "Demandez-moi « Comment faire pour [attestation / notes / orientation] ? » pour un guide détaillé.",
  ].join("\n")
}
