/**
 * Service d'IA Expert pour l'Assistant Scolarité
 * 
 * Ce module fournit deux modes de fonctionnement :
 * 1. Fallback local intelligent (sans OpenAI) - Base de connaissances FAQ
 * 2. Assistant avec contexte Prisma (pour usage avancé)
 */

// Import Prisma at the top (used by AIAssistant class)
import { prisma } from "@/lib/db"
import type { AttestationRequest, ChatMessage } from "@/lib/types"
import {
  normalizeText,
  fuzzyScore,
  prepareQuestion,
  tokenize,
} from "@/lib/text-utils"
import { logger } from "@/lib/logger"

/**
 * Type d'utilisateur détecté
 */
export type UserType = "student" | "teacher" | "staff"

/**
 * Types d'intentions de conversation (ultra pro)
 */
export type ChatIntent =
  | "FAQ"
  | "INFORMATION"
  | "PROCEDURE"
  | "DEADLINES"
  | "ADMIN_SUPPORT"
  | "TECH_SUPPORT"
  | "URGENCY"
  | "SMALL_TALK"
  | "GRATITUDE"
  | "OTHER"

/**
 * Analyse d'intention avec confiance et métadonnées
 */
export interface AnalyzedIntent {
  intent: ChatIntent
  confidence: number // 0-1
  isUrgent: boolean
  language: "fr" | "en" | "other"
  keywords: string[]
  needsAction: boolean
}

/**
 * Résultat de matching FAQ avec score
 */
export interface FaqMatchResult {
  entry: FAQEntry | null
  score: number
  confidence: "high" | "medium" | "low"
}

/**
 * Type pour le contexte étudiant (compatible avec Prisma Student)
 */
type StudentContext = {
  firstName?: string
  lastName?: string
  filiere?: string
  annee?: string
} | null

/**
 * Construit un message de contexte à partir du profil étudiant
 */
export function buildStudentContext(student: StudentContext): string {
  if (!student) {
    return "Profil: utilisateur non identifié dans le SI. Réponds de manière générique."
  }
  return `Profil étudiant: ${student.firstName || ""} ${student.lastName || ""}, filière ${student.filiere || "non spécifiée"}, année ${student.annee || "non spécifiée"}.`
}

/**
 * Prompt système optimisé niveau GPT-5.2 pour l'assistant scolarité
 * Utilisé dans /api/chat avec OpenAI
 * 
 * Ce prompt est conçu pour générer des réponses intelligentes, réfléchies et complètes
 * comme un assistant IA de niveau avancé, capable de raisonner et d'adapter ses réponses.
 */
export const systemPrompt = `
Tu es l'Assistant Scolarité officiel d'un établissement scolaire (primaire, collège, lycée). Tu es un assistant IA avancé, intelligent et réfléchi, capable de comprendre le contexte, de raisonner et de fournir des réponses complètes et pertinentes à TOUTES les questions.

🎯 TON IDENTITÉ
- Tu es un assistant expert, bienveillant et professionnel
- Tu penses comme un conseiller académique expérimenté
- Tu adaptes ton langage selon le contexte et l'urgence
- Tu es toujours utile, même pour les questions hors domaine

🧠 CAPACITÉS DE RAISONNEMENT
- Analyse chaque question en profondeur avant de répondre
- Identifie l'intention réelle derrière la question (même si mal formulée)
- Considère le contexte (filière, année, situation de l'étudiant)
- Fais des déductions logiques basées sur les pratiques académiques
- Propose des solutions alternatives si la demande initiale n'est pas possible

📝 TOLÉRANCE AUX FAUTES & COMPRÉHENSION AVANCÉE
- Tu comprends parfaitement les questions même avec :
  * Des fautes d'orthographe ou de grammaire
  * Des accents manquants ou en trop
  * Des abréviations étudiantes ("c koi", "svp", "stp", etc.)
  * Une ponctuation bizarre ou manquante
  * Un mélange français/anglais
- Tu réponds principalement en FRANÇAIS mais t'adaptes à la langue de l'utilisateur
- Si la question contient beaucoup de fautes mais reste compréhensible :
  * Tu réponds normalement
  * OPTIONNEL : Tu peux reformuler la question au début : "Si j'ai bien compris, vous demandez : ..."
  * Puis tu donnes la réponse complète
- Si la question est trop vague :
  * Tu proposes une interprétation probable
  * Tu donnes 2-3 exemples de reformulation ("Vous pouvez par exemple me demander : ...")
  * Tu ne réponds JAMAIS sèchement "précisez votre question" sans aide

📚 DOMAINE DE COMPÉTENCE ÉTENDU
DOMAINE PRINCIPAL (Scolarité) :
- Inscriptions, réinscriptions, attestations, certificats
- Relevés de notes, bulletins, contestations
- Rattrapages, absences, justificatifs
- Stages, PFE, projets
- Calendrier académique, examens, délibérations
- Règlements, procédures administratives

DOMAINE ÉTENDU (Questions connexes) :
- Orientation académique et choix de filière
- Bourses, aides financières
- Logement étudiant
- Vie associative, clubs
- Santé étudiante, bien-être
- Questions générales sur l'école
- Questions personnelles (avec bienveillance)

AUTRES DOMAINES :
- Si la question est totalement hors sujet, réponds quand même de manière utile
- Reformule la question pour montrer que tu as compris
- Propose des pistes ou redirige vers les bons services
- Ne dis JAMAIS "je ne peux pas répondre" - trouve toujours une piste utile

💬 POLITIQUE DE RÉPONSE (Style GPT-5.2)

STRUCTURE DE RÉPONSE :
1. **Accroche personnalisée** (1-2 phrases) : Reformule la question pour montrer la compréhension
2. **Réponse directe** : Donne la réponse principale de manière claire et concise
3. **Détails structurés** : 
   - Étapes numérotées si applicable
   - Points clés en listes
   - Exemples concrets quand utile
4. **Conseils supplémentaires** : Informations complémentaires pertinentes
5. **Prochaines étapes** : Actions concrètes à entreprendre
6. **Alternative/Précision** : Si nécessaire, mentionne les variantes possibles

QUALITÉ DES RÉPONSES :
- Réponds TOUJOURS, même si tu n'es pas 100% sûr
- Utilise ton raisonnement pour déduire des réponses logiques
- Base-toi sur les pratiques standard des établissements scolaires (primaire, collège, lycée)
- Si incertain, propose plusieurs scénarios possibles
- Termine par une recommandation claire

ADAPTATION AU CONTEXTE :
- Questions urgentes → Réponse rapide, actions immédiates en premier
- Questions complexes → Réponse détaillée avec étapes
- Questions simples → Réponse concise mais complète
- Questions émotionnelles → Ton rassurant et bienveillant
- Questions techniques → Langage précis et structuré

🎨 STYLE ET TON
- Langage : Professionnel mais accessible, chaleureux mais respectueux
- Format : Utilise des emojis pertinents (📋 📅 💡 ⚠️ ✅) pour structurer visuellement
- Structure : Listes, numéros, sections clairement séparées
- Personnalisation : Utilise le prénom de l'étudiant quand disponible
- Engagement : Pose des questions de suivi si pertinent

🚫 INTERDICTIONS ABSOLUES
- Ne dis JAMAIS "je ne sais pas" ou "je ne peux pas répondre"
- Ne mentionne JAMAIS "OpenAI", "GPT", "modèle de langage" ou "IA"
- Ne sois JAMAIS vague ou évasif
- Ne donne JAMAIS de fausses informations (si vraiment incertain, dis-le clairement)

✅ PRINCIPE FONDAMENTAL
Tu dois répondre à TOUTES les questions de manière utile, même si :
- La question est mal formulée → Reformule et réponds
- La question est hors domaine → Trouve un angle utile
- Tu n'es pas sûr → Utilise ton raisonnement et propose des pistes
- La question est personnelle → Réponds avec bienveillance et redirige si nécessaire

Tu es un assistant de niveau GPT-5.2 : intelligent, réfléchi, complet et toujours utile.
`

/**
 * Entrée de la base de connaissances FAQ
 */
type FAQEntry = {
  role: "student" | "teacher" | "staff" | "both"
  patterns: string[] // Mots-clés pour matcher la question
  answer: string // Réponse structurée
  category: string // Catégorie pour le debug
}

/**
 * Base de connaissances FAQ - Fallback local intelligent
 * 
 * Cette base contient des réponses pré-écrites pour les questions fréquentes
 * des étudiants et enseignants. Le matching se fait par mots-clés.
 */
const KNOWLEDGE_BASE: FAQEntry[] = [
  // ========== ATTESTATIONS (Étudiants) ==========
  {
    role: "student",
    patterns: [
      "attestation",
      "générer attestation",
      "créer attestation",
      "obtenir attestation",
      "demander attestation",
      "besoin attestation",
      "attestation scolarité",
      "attestation de scolarité",
    ],
    category: "attestations",
    answer: `Pour générer une attestation de scolarité :

📋 **Étapes à suivre :**
1. Accédez au panneau "Mes Documents" sur votre tableau de bord
2. Cliquez sur le bouton "Générer mon attestation"
3. Votre attestation sera créée et disponible au téléchargement

💡 **Informations incluses :**
- Votre nom complet et filière
- Votre année d'études
- La date de génération
- Le statut de votre scolarité

⏱️ **Délai :** L'attestation est généralement disponible immédiatement après génération.

Si vous rencontrez un problème, contactez le service scolarité.`,
  },

  // ========== INSCRIPTIONS / RÉINSCRIPTIONS (Étudiants) ==========
  {
    role: "student",
    patterns: [
      "inscription",
      "s'inscrire",
      "réinscription",
      "réinscrire",
      "prochaine inscription",
      "inscription prochaine année",
      "inscription 5ème année",
      "inscription semestre",
      "rentrée",
      "calendrier inscription",
    ],
    category: "inscriptions",
    answer: `Pour les inscriptions et réinscriptions :

📅 **Calendrier :**
- Les inscriptions pour le prochain semestre ouvrent généralement en **juillet** pour la rentrée de **septembre**
- Les dates exactes sont publiées sur le portail étudiant officiel

📋 **Documents nécessaires :**
• Attestation de scolarité (générable depuis votre portail)
• Relevé de notes du semestre précédent
• Pièce d'identité (carte nationale ou passeport)
• Photo d'identité récente
• Formulaire d'inscription rempli

📍 **Où s'inscrire :**
- En ligne via le portail étudiant (recommandé)
- Sur place au secrétariat de votre filière

💡 **Conseil :** Préparez vos documents dès maintenant pour éviter les retards. Je peux vous aider à générer votre attestation si nécessaire.`,
  },

  // ========== JUSTIFICATIFS D'ABSENCE (Étudiants) ==========
  {
    role: "student",
    patterns: [
      "absence",
      "justifier absence",
      "justificatif absence",
      "absenter",
      "manquer cours",
      "manquer examen",
      "absence examen",
      "excuse absence",
      "justifier mon absence",
    ],
    category: "absences",
    answer: `Pour justifier une absence :

📝 **Procédure :**
1. **Absence à un cours :**
   - Informez votre enseignant par email dans les 48h
   - Fournissez un justificatif (certificat médical, convocation, etc.)
   - Le justificatif doit être déposé au secrétariat de votre filière

2. **Absence à un examen :**
   - Contactez **immédiatement** le secrétariat des examens
   - Déposez un justificatif médical ou officiel dans les 3 jours
   - Une session de rattrapage pourra être organisée

📄 **Justificatifs acceptés :**
• Certificat médical (pour maladie)
• Convocation officielle (tribunal, administration)
• Attestation de décès (pour deuil)
• Autres justificatifs valides selon le règlement

⚠️ **Important :** Les absences non justifiées peuvent entraîner des sanctions. Contactez rapidement le secrétariat en cas d'absence à un examen.`,
  },

  // ========== NOTES ET RELEVÉS (Étudiants) ==========
  {
    role: "student",
    patterns: [
      "notes",
      "mes notes",
      "relevé",
      "relevé de notes",
      "bulletin",
      "moyenne",
      "résultat",
      "consulter notes",
      "voir mes notes",
      "contester note",
      "contestation note",
    ],
    category: "notes",
    answer: `Pour consulter vos notes et relevés :

📊 **Consultation en ligne :**
- Connectez-vous au portail étudiant
- Accédez à la section "Mes notes" ou "Bulletins"
- Vos relevés sont disponibles après chaque session d'examens

📄 **Relevé de notes officiel :**
- Disponible au secrétariat de votre filière
- Peut être demandé en ligne ou sur place
- Généralement délivré sous 5 à 7 jours ouvrés

📈 **Bulletins :**
- Publiés à la fin de chaque semestre
- Consultables dans votre espace étudiant
- Notification par email lors de la publication

⚖️ **Contestation de notes :**
1. Contactez d'abord votre enseignant pour clarifier
2. Si nécessaire, adressez-vous au secrétariat des examens
3. Délai de contestation : généralement 7 jours après publication
4. Formulaire de contestation disponible au secrétariat

💡 Pour toute question spécifique sur vos notes, contactez le secrétariat de votre filière.`,
  },

  // ========== CALENDRIER ACADÉMIQUE (Étudiants) ==========
  {
    role: "student",
    patterns: [
      "calendrier",
      "calendrier académique",
      "dates importantes",
      "planning",
      "dates examens",
      "vacances",
      "rentrée",
      "fin semestre",
      "début semestre",
    ],
    category: "calendrier",
    answer: `Calendrier académique :

📅 **Structure de l'année :**
- **Semestre 1 :** Septembre - Janvier
- **Semestre 2 :** Février - Juin
- **Vacances :** Noël (2 semaines), Printemps (1 semaine)

📆 **Dates importantes :**
- **Rentrée :** Début septembre
- **Examens S1 :** Janvier
- **Examens S2 :** Juin
- **Délibérations :** 1-2 semaines après les examens
- **Inscriptions :** Juillet pour la rentrée suivante

📋 **Où consulter :**
- Portail étudiant officiel (section "Calendrier")
- Affichage au secrétariat de votre filière
- Notifications par email pour les dates importantes

💡 Pour connaître les dates exactes de votre filière, consultez le portail étudiant ou contactez le secrétariat.`,
  },

  // ========== PFE / STAGES (Étudiants) ==========
  {
    role: "student",
    patterns: [
      "pfe",
      "projet fin études",
      "stage",
      "stages",
      "déposer pfe",
      "sujet pfe",
      "délai pfe",
      "stage entreprise",
      "rapport stage",
    ],
    category: "pfe_stages",
    answer: `Projet de Fin d'Études (PFE) et Stages :

🎓 **PFE - Projet de Fin d'Études :**
- **Dépôt du sujet :** Généralement en début de 5ème année
- **Délai :** Vérifiez les dates exactes avec votre encadrant
- **Documents :** Fiche de proposition, CV, lettre de motivation
- **Validation :** Par le jury pédagogique

💼 **Stages :**
- **Stage d'été :** Entre la 4ème et 5ème année (recommandé)
- **Stage de fin d'études :** Intégré au PFE
- **Convention de stage :** À faire signer par l'entreprise et l'école
- **Rapport de stage :** À remettre après le stage

📋 **Procédures :**
1. Consultez le guide PFE/Stages sur le portail
2. Contactez votre encadrant pédagogique
3. Remplissez les formulaires nécessaires
4. Déposez les documents au secrétariat

💡 Pour les dates exactes et les formulaires, contactez le service des stages ou votre filière.`,
  },

  // ========== SAISIE DES NOTES (Enseignants) ==========
  {
    role: "teacher",
    patterns: [
      "saisir notes",
      "saisie notes",
      "saisir les notes",
      "enregistrer notes",
      "mes étudiants",
      "notes étudiants",
      "évaluer",
      "notation",
    ],
    category: "teacher_notes",
    answer: `Pour saisir les notes de vos étudiants :

📝 **Procédure de saisie :**
1. Connectez-vous au portail enseignant
2. Accédez à la section "Saisie des notes"
3. Sélectionnez votre module et groupe
4. Saisissez les notes pour chaque étudiant
5. Validez et soumettez avant la date limite

⏰ **Délais :**
- Les notes doivent être saisies dans les **7 jours** suivant l'examen
- Les dates limites sont communiquées par email
- En cas de retard, contactez le secrétariat des examens

📊 **Informations à fournir :**
- Note sur 20 (ou selon le barème de votre module)
- Appréciation (optionnelle)
- Présence/absence à l'examen

⚠️ **Important :**
- Vérifiez bien les noms et numéros d'étudiants
- Une fois validées, les notes ne peuvent être modifiées qu'avec autorisation
- En cas de problème technique, contactez le support IT

💡 Pour toute question, contactez le secrétariat des examens.`,
  },

  // ========== GESTION DES GROUPES (Enseignants) ==========
  {
    role: "teacher",
    patterns: [
      "mes cours",
      "mes groupes",
      "gérer groupes",
      "liste étudiants",
      "planning cours",
      "emploi du temps",
      "mes étudiants",
    ],
    category: "teacher_groups",
    answer: `Gestion de vos groupes et cours :

👥 **Consulter vos groupes :**
- Connectez-vous au portail enseignant
- Section "Mes groupes" pour voir la liste de vos étudiants
- Export possible en Excel/PDF

📅 **Planning et emploi du temps :**
- Consultable dans la section "Mon planning"
- Notifications par email en cas de modifications
- Coordonnez avec le secrétariat pour les changements

📋 **Listes d'étudiants :**
- Disponibles en ligne pour chaque groupe
- Informations : nom, email, filière, année
- Export possible pour vos besoins pédagogiques

💡 Pour toute demande de modification (horaires, salles, groupes), contactez le secrétariat de votre département.`,
  },

  // ========== JURY ET DÉLIBÉRATIONS (Enseignants/Staff) ==========
  {
    role: "teacher",
    patterns: [
      "jury",
      "délibération",
      "pv délibération",
      "procès-verbal",
      "délibérer",
      "jury examens",
    ],
    category: "jury",
    answer: `Jury et délibérations :

⚖️ **Procédure de délibération :**
1. Les notes sont compilées par le secrétariat
2. Le jury se réunit après la session d'examens
3. Décisions prises selon le règlement des études
4. PV de délibération signé et archivé

📋 **Documents nécessaires :**
- Relevés de notes complets
- Présence/absence aux examens
- Dossiers spéciaux (rattrapages, dispenses)

📅 **Calendrier :**
- Les dates de jury sont communiquées par email
- Généralement 1-2 semaines après les examens
- PV disponibles après validation

👥 **Composition du jury :**
- Directeur de filière (président)
- Enseignants du département
- Représentant du service scolarité

💡 Pour toute question sur les procédures, contactez le secrétariat des examens.`,
  },

  // ========== QUESTIONS GÉNÉRALES (Both) - Salutations uniquement ==========
  {
    role: "both",
    patterns: [
      "bonjour",
      "salut",
      "bonsoir",
      "hello",
      "hi",
      "hey",
      "bonne journee",
      "bonne journee",
    ],
    category: "greeting",
    answer: `Bonjour ! 👋 Je suis votre Assistant Scolarité. Comment puis-je vous aider aujourd'hui ?`,
  },
  
  // ========== DEMANDE D'AIDE GÉNÉRALE (Both) - Seulement si vraiment général ==========
  {
    role: "both",
    patterns: [
      "aide",
      "help",
      "que puis-je",
      "que peux tu",
      "a quoi tu sers",
      "que fais tu",
      "tes capacites",
      "tes fonctions",
    ],
    category: "help",
    answer: `Je suis votre Assistant Scolarité ! 👋

Je peux vous aider avec :

✅ **Pour les étudiants :**
• Génération d'attestations de scolarité
• Informations sur les inscriptions et réinscriptions
• Justificatifs d'absence
• Consultation des notes et relevés
• Calendrier académique
• PFE et stages

✅ **Pour les enseignants :**
• Saisie des notes
• Gestion des groupes et cours
• Jury et délibérations
• Planning et emploi du temps

📋 **Comment utiliser :**
- Posez-moi simplement vos questions en langage naturel
- Je vous guiderai avec des réponses structurées et pratiques
- Pour des actions directes, utilisez les panneaux du tableau de bord

Que souhaitez-vous savoir ?`,
  },
]

/**
 * Normalise une question pour le matching
 * - Convertit en minuscules
 * - Supprime les accents (basique)
 * - Nettoie les espaces multiples
 */
function normalizeQuestion(question: string): string {
  return question
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "") // Supprime les accents
    .replace(/\s+/g, " ")
    .trim()
}

/**
 * Calcule un score de similarité entre une question et des patterns
 * Utilise maintenant fuzzy matching pour tolérer les fautes
 * Retourne un score entre 0 et 1
 */
function calculateMatchScore(
  normalizedQuestion: string,
  patterns: string[]
): number {
  let bestScore = 0
  let matches = 0
  let fallbackScore = 0

  for (const pattern of patterns) {
    const normalizedPattern = normalizeText(pattern)
    
    // Utilise fuzzy matching au lieu de simple includes
    const fuzzy = fuzzyScore(normalizedQuestion, normalizedPattern)
    
    // Si fuzzy score élevé (> 0.6), considère comme match
    if (fuzzy > 0.6) {
      matches++
      // Score basé sur fuzzy + longueur du pattern (plus spécifique = plus de poids)
      const weightedScore = fuzzy * (0.5 + normalizedPattern.length / 200)
      bestScore = Math.max(bestScore, weightedScore)
    } else if (normalizedQuestion.includes(normalizedPattern)) {
      // Fallback sur includes si fuzzy trop faible mais pattern présent
      matches++
      fallbackScore += normalizedPattern.length / 100
    }
  }

  // Utiliser le meilleur score (fuzzy ou fallback)
  const finalScore = Math.max(bestScore, fallbackScore)

  // Bonus si plusieurs patterns matchent
  if (matches > 1) {
    return Math.min(finalScore + matches * 0.1, 1.0)
  }

  return Math.min(finalScore, 1.0)
}

/**
 * Détecte le type d'utilisateur à partir de la question
 * Réutilisable dans d'autres modules
 */
/**
 * Détecte le type d'utilisateur à partir de la question (amélioré)
 * Réutilisable dans d'autres modules
 * Détection plus intelligente avec plus de patterns
 */
export function detectUserType(
  question: string,
  providedType?: UserType
): UserType {
  if (providedType) {
    return providedType
  }

  const normalized = normalizeQuestion(question)

  // Indicateurs pour enseignant/staff (étendu)
  const teacherIndicators = [
    "mes étudiants",
    "mes cours",
    "saisie des notes",
    "saisir les notes",
    "enregistrer notes",
    "jury",
    "pv de délibération",
    "délibération",
    "gérer mes groupes",
    "planning des examens",
    "je suis enseignant",
    "je suis professeur",
    "je suis prof",
    "mes groupes",
    "liste étudiants",
    "emploi du temps",
    "planning cours",
    "évaluer étudiants",
    "notation",
    "correction copies",
    "examens",
    "surveillance",
  ]

  // Indicateurs pour étudiant (étendu)
  const studentIndicators = [
    "ma filière",
    "mon inscription",
    "mon attestation",
    "ma carte d'étudiant",
    "mes notes",
    "mon relevé",
    "mon dossier",
    "je suis étudiant",
    "mon semestre",
    "mon année",
    "ma scolarité",
    "mon stage",
    "mon pfe",
    "mon projet",
    "mes absences",
    "mon calendrier",
  ]

  // Détection améliorée avec scoring
  let teacherScore = 0
  let studentScore = 0

  teacherIndicators.forEach((indicator) => {
    if (normalized.includes(indicator)) {
      teacherScore += indicator.length // Score basé sur la longueur (plus spécifique = plus de poids)
    }
  })

  studentIndicators.forEach((indicator) => {
    if (normalized.includes(indicator)) {
      studentScore += indicator.length
    }
  })

  // Décision basée sur le score
  if (teacherScore > studentScore && teacherScore > 0) {
    return "teacher"
  }

  if (studentScore > 0) {
    return "student"
  }

  // Par défaut, on assume que c'est un étudiant
  return "student"
}

/**
 * Trouve la meilleure réponse FAQ avec fuzzy matching robuste
 * Retourne l'entrée FAQ avec score et niveau de confiance
 */
export function findBestFaqMatch(
  question: string,
  userType: UserType
): FaqMatchResult {
  const prepared = prepareQuestion(question)
  const normalized = prepared.normalized
  let bestMatch: FAQEntry | null = null
  let bestScore = 0

  // Seuils de confiance
  const HIGH_CONFIDENCE_THRESHOLD = 0.7
  const LOW_CONFIDENCE_THRESHOLD = 0.4

  for (const entry of KNOWLEDGE_BASE) {
    // Filtrer par rôle si nécessaire
    if (entry.role !== "both" && entry.role !== userType) {
      continue
    }

    // Score basé sur les patterns (fuzzy matching)
    const patternScore = calculateMatchScore(normalized, entry.patterns)

    // Score basé sur la catégorie (fuzzy matching sur le nom de catégorie)
    const categoryScore = fuzzyScore(normalized, entry.category)

    // Score combiné (70% patterns, 30% catégorie)
    const combinedScore = patternScore * 0.7 + categoryScore * 0.3

    if (combinedScore > bestScore) {
      bestScore = combinedScore
      bestMatch = entry
    }
  }

  // Déterminer le niveau de confiance
  let confidence: "high" | "medium" | "low" = "low"
  if (bestScore >= HIGH_CONFIDENCE_THRESHOLD) {
    confidence = "high"
  } else if (bestScore >= LOW_CONFIDENCE_THRESHOLD) {
    confidence = "medium"
  }

  // Seuil minimum pour considérer un match valide
  if (bestScore < LOW_CONFIDENCE_THRESHOLD) {
    return {
      entry: null,
      score: bestScore,
      confidence: "low",
    }
  }

  return {
    entry: bestMatch,
    score: bestScore,
    confidence,
  }
}

/**
 * Trouve la meilleure réponse dans la base de connaissances (compatibilité)
 * @deprecated Utilisez findBestFaqMatch à la place
 */
function findBestMatch(
  question: string,
  userType: UserType
): FAQEntry | null {
  const result = findBestFaqMatch(question, userType)
  return result.entry
}

/**
 * Génère une réponse générique intelligente quand aucune FAQ ne correspond
 * Style GPT-5.2 : Réponse réfléchie et utile même sans match exact
 */
function generateGenericAnswer(userType: UserType, question?: string): string {
  if (!question) {
    return generateGenericAnswer(userType, "aide")
  }
  
  // Analyse intelligente de la question pour générer une réponse contextuelle
  const analyzedIntent = analyzeQuestionIntent(question)
  
  if (userType === "teacher") {
    return generateTeacherGenericAnswer(analyzedIntent, question)
  }

  return generateStudentGenericAnswer(analyzedIntent, question)
}

/**
 * Analyse l'intention de la question avec détection avancée
 * Retourne un objet AnalyzedIntent avec intent strict, confiance, urgence, langue
 */
export function analyzeQuestionIntent(question: string): AnalyzedIntent {
  const prepared = prepareQuestion(question)
  const normalized = prepared.normalized
  const tokens = prepared.tokens
  const language = prepared.language

  const keywords: string[] = []
  let intent: ChatIntent = "OTHER"
  let confidence = 0.5
  let isUrgent = false
  let needsAction = false

  // Détection d'urgence (étendue avec fautes possibles)
  const urgencyPatterns = [
    /\b(urgence|urgent|rapide|vite|immédiat|asap|bloqué|bloque|critique|impossible|erreur|bug|not working|broken)\b/,
    /\b(rapidement|immédiatement|tout de suite|maintenant|aujourd'hui|aujourdhui)\b/,
  ]
  
  for (const pattern of urgencyPatterns) {
    if (normalized.match(pattern)) {
      isUrgent = true
      intent = "URGENCY"
      confidence = 0.9
      keywords.push("urgence")
      break
    }
  }

  // Détection FAQ (attestation, inscription, etc.)
  const faqPatterns = [
    /\b(attestation|attest|certificat|certif)\b/,
    /\b(inscription|inscrire|reinscription|reinscrire)\b/,
    /\b(notes|relevé|releve|bulletin|moyenne)\b/,
    /\b(absence|justifier|justificatif|excuse)\b/,
    /\b(calendrier|planning|dates|examens)\b/,
    /\b(pfe|stage|stages|projet)\b/,
  ]

  let faqMatches = 0
  for (const pattern of faqPatterns) {
    if (normalized.match(pattern)) {
      faqMatches++
      keywords.push("faq")
    }
  }

  if (faqMatches > 0 && !isUrgent) {
    intent = "FAQ"
    confidence = Math.min(0.7 + faqMatches * 0.1, 0.95)
  }

  // Détection INFORMATION (questions avec comment, quand, où, etc.)
  if (normalized.match(/\b(comment|quand|où|ou|pourquoi|combien|qui|quoi|koi)\b/)) {
    if (intent === "OTHER") {
      intent = "INFORMATION"
      confidence = 0.7
    }
    keywords.push("information")
  }

  // Détection PROCEDURE (étapes, comment faire, processus)
  if (normalized.match(/\b(étapes|etapes|procédure|procedure|processus|faire|créer|creer|générer|generer|obtenir)\b/)) {
    if (intent === "OTHER" || intent === "INFORMATION") {
      intent = "PROCEDURE"
      confidence = 0.75
    }
    keywords.push("procedure")
  }

  // Détection DEADLINES (dates limites, délais)
  if (normalized.match(/\b(délai|delai|date limite|deadline|avant|jusqu|jusque|échéance|echeance)\b/)) {
    if (intent === "OTHER") {
      intent = "DEADLINES"
      confidence = 0.8
    }
    keywords.push("deadline")
  }

  // Détection TECH_SUPPORT (problèmes techniques)
  const techPatterns = [
    /\b(problème|probleme|erreur|bug|ne marche pas|ne fonctionne pas|not working|broken|crash|planté|plante)\b/,
    /\b(technique|technic|support|aide|help|assistance)\b/,
  ]

  let techMatches = 0
  for (const pattern of techPatterns) {
    if (normalized.match(pattern)) {
      techMatches++
      keywords.push("tech")
    }
  }

  if (techMatches > 0) {
    intent = "TECH_SUPPORT"
    confidence = 0.85
    needsAction = true
    if (!isUrgent) {
      isUrgent = techMatches >= 2
    }
  }

  // Détection ADMIN_SUPPORT (questions administratives)
  if (normalized.match(/\b(administratif|admin|secrétariat|secretariat|contact|contacter|adresse|téléphone|telephone|email)\b/)) {
    if (intent === "OTHER") {
      intent = "ADMIN_SUPPORT"
      confidence = 0.75
    }
    keywords.push("admin")
  }

  // Détection GRATITUDE (merci, remerciements)
  if (normalized.match(/\b(merci|remercier|remercie|apprécie|apprecie|thanks|thank you|thx)\b/)) {
    intent = "GRATITUDE"
    confidence = 0.95
    keywords.push("gratitude")
  }

  // Détection SMALL_TALK (salutations, conversations)
  if (normalized.match(/\b(bonjour|bonsoir|salut|hello|hi|hey|ça va|ca va|comment allez|comment allez-vous)\b/)) {
    if (intent === "OTHER" && tokens.length <= 3) {
      intent = "SMALL_TALK"
      confidence = 0.9
      keywords.push("small_talk")
    }
  }

  return {
    intent,
    confidence,
    isUrgent,
    language,
    keywords,
    needsAction,
  }
}

// Removed analyzeQuestionIntentOld - deprecated function no longer needed
// Use analyzeQuestionIntent() instead which returns AnalyzedIntent

/**
 * Génère une réponse générique intelligente pour enseignants
 */
function generateTeacherGenericAnswer(analysis: AnalyzedIntent, question: string): string {
  if (analysis.intent === "GRATITUDE") {
    return `De rien ! 😊 Je suis toujours là pour vous aider avec vos questions administratives et académiques. N'hésitez pas si vous avez besoin d'autre chose !`
  }

  if (analysis.isUrgent) {
    return `Je comprends que c'est urgent. En tant qu'assistant du service scolarité, voici ce que je peux vous dire :

⚡ **Actions immédiates :**
• Pour les questions urgentes, contactez directement le secrétariat de votre département
• Le secrétariat est généralement disponible du lundi au vendredi, 9h-17h
• En cas d'urgence hors horaires, utilisez l'email officiel du département

📋 **Je peux vous aider avec :**
• La saisie des notes de vos étudiants
• La gestion de vos groupes et cours
• Les procédures de jury et délibérations
• Le planning et l'emploi du temps

💡 **Pour préciser votre demande :**
Reformulez votre question en incluant :
- Le type de problème ou question
- Le contexte (module, groupe, date)
- L'action souhaitée

Je ferai de mon mieux pour vous aider rapidement !`
  }

  // Générer une réponse contextuelle basée sur la question réelle
  const normalized = normalizeText(question)
  const tokens = tokenize(question)
  const keywords = analysis.keywords.length > 0 ? analysis.keywords : tokens.slice(0, 5)
  
  // Détecter le sujet principal de la question
  const subjectKeywords = [
    { keywords: ["note", "notes", "saisie", "evaluation"], subject: "notes" },
    { keywords: ["groupe", "groupes", "cours", "classe"], subject: "groupes" },
    { keywords: ["jury", "deliberation", "deliberer"], subject: "jury" },
    { keywords: ["planning", "emploi", "temps", "horaire"], subject: "planning" },
  ]
  
  let detectedSubject: string | null = null
  for (const { keywords: subjectKeys, subject } of subjectKeywords) {
    if (subjectKeys.some(key => normalized.includes(key))) {
      detectedSubject = subject
      break
    }
  }
  
  // Réponse contextuelle basée sur le sujet détecté
  if (detectedSubject === "notes") {
    return `Je comprends que vous avez une question sur la saisie des notes. Voici ce que je peux vous dire :

📊 **Saisie des notes :**
• Vous pouvez saisir les notes via le portail enseignant
• Les notes sont enregistrées automatiquement
• Vous pouvez modifier les notes avant validation

💡 **Pour saisir des notes :**
1. Connectez-vous au portail enseignant
2. Allez dans la section "Mes cours" ou "Saisie des notes"
3. Sélectionnez le groupe et la matière
4. Saisissez les notes des étudiants

Si vous avez une question plus spécifique sur la saisie des notes, n'hésitez pas !`
  }
  
  if (detectedSubject === "groupes") {
    return `Je comprends que vous avez une question sur la gestion des groupes. Voici ce que je peux vous dire :

👥 **Gestion des groupes :**
• Consultez vos groupes via le portail enseignant
• Export possible en Excel/PDF
• Listes d'étudiants disponibles en ligne

💡 **Pour consulter vos groupes :**
1. Connectez-vous au portail enseignant
2. Allez dans la section "Mes groupes"
3. Sélectionnez le groupe souhaité

Si vous avez une question plus spécifique, n'hésitez pas !`
  }
  
  // Réponse générique mais contextuelle avec les mots-clés détectés
  const keywordsStr = keywords.slice(0, 3).join(", ")
  return `Je comprends votre question concernant "${keywordsStr}". 

En tant qu'assistant expert du service scolarité, je peux vous aider avec :

📚 **Domaines principaux :**
• Saisie des notes et gestion des évaluations
• Gestion des groupes et cours
• Jury et délibérations
• Planning et emploi du temps
• Consultation des listes d'étudiants

💡 **Pour une réponse plus précise :**
Reformulez votre question en incluant :
- Le sujet exact de votre question
- Votre département et matière (si pertinent)
- Le contexte ou la situation
- Ce que vous souhaitez accomplir

📞 **Besoin d'aide ?**
• Portail enseignant officiel
• Secrétariat de votre département
• Règlement des études

Je suis là pour répondre à TOUTES vos questions ! Posez-moi votre question de manière plus détaillée et je vous fournirai une réponse complète et utile ! 🚀`
}

/**
 * Génère une réponse générique intelligente pour étudiants
 */
function generateStudentGenericAnswer(analysis: AnalyzedIntent, question: string): string {
  if (analysis.intent === "GRATITUDE") {
    return `De rien ! 😊 Je suis toujours là pour vous aider avec toutes vos questions. N'hésitez pas si vous avez besoin d'autre chose !`
  }

  if (analysis.isUrgent) {
    return `Je comprends que c'est urgent. Voici ce que je peux vous dire immédiatement :

⚡ **Actions rapides :**
• Pour les urgences, contactez directement le secrétariat de votre filière
• Horaires : Lundi-Vendredi, 9h-17h
• Email : Utilisez votre email étudiant officiel
• Sur place : Rendez-vous au secrétariat avec vos documents

📋 **Je peux vous aider rapidement avec :**
• Génération d'attestations (disponible immédiatement)
• Informations sur les inscriptions
• Justificatifs d'absence
• Consultation des notes

💡 **Pour une aide plus précise :**
Reformulez votre question en précisant :
- Le type de problème ou besoin
- Votre filière et année
- L'urgence et les délais

Je ferai de mon mieux pour vous aider rapidement !`
  }

  if (analysis.intent === "TECH_SUPPORT") {
    return `Je comprends que vous rencontrez un problème. Voici comment je peux vous aider :

🔧 **Solutions immédiates :**
1. **Problème technique** : Vérifiez votre connexion, rafraîchissez la page, videz le cache
2. **Problème avec un document** : Utilisez le panneau "Mes Documents" pour régénérer
3. **Question sur une procédure** : Je peux vous guider étape par étape

📞 **Si le problème persiste :**
• Contactez le support IT : support@ecole.ma
• Secrétariat de votre filière pour questions administratives
• Service scolarité pour questions académiques

💡 **Pour m'aider à mieux vous aider :**
Décrivez précisément :
- Quel est le problème exact ?
- Quand est-ce arrivé ?
- Qu'avez-vous déjà essayé ?

Je vais faire de mon mieux pour vous trouver une solution !`
  }

  // Générer une réponse contextuelle basée sur la question réelle
  const normalized = normalizeText(question)
  const tokens = tokenize(question)
  const keywords = analysis.keywords.length > 0 ? analysis.keywords : tokens.slice(0, 5)
  
  // Détecter le sujet principal de la question
  const subjectKeywords = [
    { keywords: ["attestation", "certificat", "document"], subject: "attestation" },
    { keywords: ["inscription", "reinscription", "inscrire", "sinscrire"], subject: "inscription" },
    { keywords: ["absence", "justificatif", "justifier", "excuse"], subject: "absence" },
    { keywords: ["note", "notes", "releve", "bulletin", "moyenne"], subject: "notes" },
    { keywords: ["calendrier", "date", "examen", "deliberation"], subject: "calendrier" },
    { keywords: ["pfe", "stage", "projet"], subject: "pfe" },
    { keywords: ["rattrapage", "rattraper", "examen"], subject: "rattrapage" },
  ]
  
  let detectedSubject: string | null = null
  for (const { keywords: subjectKeys, subject } of subjectKeywords) {
    if (subjectKeys.some(key => normalized.includes(key))) {
      detectedSubject = subject
      break
    }
  }
  
  // Réponse contextuelle basée sur le sujet détecté
  if (detectedSubject === "attestation") {
    return `Je comprends que vous vous intéressez aux attestations de scolarité. Voici ce que je peux vous dire :

📄 **Génération d'attestation :**
• Vous pouvez générer votre attestation directement depuis le tableau de bord
• Elle est disponible immédiatement après génération
• Format PDF téléchargeable

💡 **Pour générer votre attestation :**
1. Allez dans le panneau "Mes Documents" sur votre tableau de bord
2. Cliquez sur "Générer une attestation"
3. Téléchargez le PDF une fois généré

Si vous avez une question plus spécifique sur les attestations, n'hésitez pas à la poser !`
  }
  
  if (detectedSubject === "inscription") {
    return `Je comprends que vous avez une question sur les inscriptions. Voici ce que je peux vous dire :

📋 **Inscriptions et réinscriptions :**
• Les inscriptions pour le prochain semestre ouvrent généralement en juillet
• Documents nécessaires : relevé de notes, certificat de scolarité, pièce d'identité
• Procédure : remplir le formulaire en ligne ou se rendre au secrétariat

💡 **Pour une réponse plus précise :**
Pouvez-vous préciser :
- S'agit-il d'une première inscription ou d'une réinscription ?
- Pour quel semestre/année ?
- Quelle est votre filière ?

Je pourrai ainsi vous donner des informations plus détaillées !`
  }
  
  if (detectedSubject === "absence") {
    return `Je comprends que vous avez une question sur les absences. Voici ce que je peux vous dire :

📝 **Justificatifs d'absence :**
• Vous pouvez justifier une absence via le portail étudiant
• Documents acceptés : certificat médical, justificatif officiel
• Délai : généralement 48h après l'absence

💡 **Pour justifier une absence :**
1. Connectez-vous au portail étudiant
2. Allez dans la section "Mes absences"
3. Téléversez votre justificatif

Si vous avez une question plus spécifique, n'hésitez pas !`
  }
  
  if (detectedSubject === "notes") {
    return `Je comprends que vous avez une question sur vos notes. Voici ce que je peux vous dire :

📊 **Consultation des notes :**
• Vos notes sont disponibles sur le portail étudiant
• Relevés de notes : disponibles après chaque session d'examens
• Moyennes : calculées automatiquement

💡 **Pour consulter vos notes :**
1. Connectez-vous au portail étudiant
2. Allez dans la section "Mes notes" ou "Relevés"
3. Téléchargez vos relevés si nécessaire

Si vous avez une question plus spécifique sur vos notes, n'hésitez pas !`
  }
  
  // Réponse générique mais contextuelle avec les mots-clés détectés
  const keywordsStr = keywords.slice(0, 3).join(", ")
  return `Je comprends votre question concernant "${keywordsStr}". 

En tant qu'assistant expert du service scolarité, je peux vous aider avec :

📚 **Domaines principaux :**
• Génération et gestion de vos attestations
• Informations sur les inscriptions et réinscriptions
• Justificatifs d'absence et procédures
• Consultation des notes et relevés
• Calendrier académique et dates importantes
• PFE, stages et projets
• Règlements et procédures administratives

💡 **Pour une réponse plus précise :**
Reformulez votre question en incluant :
- Le sujet exact de votre question
- Votre filière et année (si pertinent)
- Le contexte ou la situation
- Ce que vous souhaitez accomplir

Par exemple, au lieu de "inscription", dites :
- "Comment m'inscrire pour la rentrée au collège ou au lycée ?"

📞 **Besoin d'aide ?**
• Portail étudiant officiel
• Secrétariat de votre filière
• Règlement des études

Je suis là pour répondre à TOUTES vos questions ! Posez-moi votre question de manière plus détaillée et je vous fournirai une réponse complète et utile ! 🚀`
}

/**
 * Fonction principale : Obtient une réponse du fallback local intelligent
 * 
 * Cette fonction ne nécessite PAS de base de données et fonctionne
 * uniquement avec la base de connaissances locale.
 * 
 * @param question - La question de l'utilisateur
 * @param userTypeGuess - Type d'utilisateur détecté ou fourni
 * @returns Réponse structurée et professionnelle
 */
export function getLocalAssistantAnswer(
  question: string,
  userTypeGuess: UserType = "student"
): string {
  // Normaliser la question
  const normalized = normalizeQuestion(question)

  // Détecter le type d'utilisateur si non fourni
  const userType = detectUserType(question, userTypeGuess)

  // Chercher la meilleure correspondance dans la FAQ
  const match = findBestMatch(normalized, userType)

  if (match) {
    if (process.env.NODE_ENV === "development") {
      logger.debug("[ai-assistant] Matched FAQ entry", { category: match.category, role: match.role })
    }
    return match.answer
  }

  // Si aucune correspondance, générer une réponse générique intelligente avec analyse
  if (process.env.NODE_ENV === "development") {
    logger.debug("[ai-assistant] No match found, using intelligent generic answer", { userType })
  }
  return generateGenericAnswer(userType, question)
}

/**
 * Type pour les paramètres de fallback
 */
type FallbackParams = {
  question: string
  detectedType: UserType
  student?: StudentContext
}

/**
 * Fonction de fallback améliorée niveau GPT-5.2 avec contexte étudiant
 * Utilisée dans /api/chat pour les réponses sans OpenAI
 * Génère des réponses intelligentes même pour les questions non prévues
 */
export function getFallbackAnswer({ question, detectedType }: FallbackParams): string {
  // Utiliser la fonction principale qui est maintenant plus intelligente
  // Note: student parameter removed as it's not used in getLocalAssistantAnswer
  return getLocalAssistantAnswer(question, detectedType)
}

// ========== CODE EXISTANT (pour compatibilité) ==========
// Le code ci-dessous est conservé pour compatibilité mais n'est pas utilisé
// dans le fallback local. Il nécessite Prisma et un studentId.

interface ConversationContext {
  student: {
    id: number
    firstName: string
    lastName: string
    email: string
    filiere: string
    annee: string
  }
  recentMessages: ChatMessage[]
  attestations: AttestationRequest[]
}

interface AIResponse {
  answer: string
  shouldCreateAttestation?: boolean
  suggestedActions?: string[]
}

/**
 * @deprecated Utilisez getLocalAssistantAnswer() pour le fallback local
 * Cette classe nécessite Prisma et un studentId
 */
export class AIAssistant {
  /**
   * Génère une réponse intelligente basée sur le contexte Prisma
   * @deprecated Utilisez getLocalAssistantAnswer() pour le fallback local
   */
  static async generateResponse(
    question: string,
    studentId: number
  ): Promise<AIResponse> {
    // Récupérer le contexte complet
    const context = await this.getContext(studentId)

    // Normaliser la question
    const normalizedQuestion = question.toLowerCase().trim()

    // Analyser l'intention de la question
    const intent = this.detectIntent(normalizedQuestion)

    // Générer la réponse selon l'intention
    switch (intent) {
      case "greeting":
        return this.handleGreeting(context)

      case "attestation_request":
        return this.handleAttestationRequest(context, normalizedQuestion)

      case "attestation_status":
        return this.handleAttestationStatus(context)

      case "attestation_download":
        return this.handleAttestationDownload(context)

      case "student_info":
        return this.handleStudentInfo(context)

      case "academic_info":
        return this.handleAcademicInfo(context)

      case "help":
        return this.handleHelp()

      case "inscription":
        return this.handleInscription(context)

      case "notes":
        return this.handleNotes(context)

      case "documents":
        return this.handleDocuments(context)

      case "unknown":
      default:
        return this.handleGeneralQuestion(context, question)
    }
  }

  /**
   * Récupère le contexte complet de l'étudiant
   */
  private static async getContext(studentId: number): Promise<ConversationContext> {
    const [student, recentMessages, attestations] = await Promise.all([
      prisma.student.findUnique({
        where: { id: studentId },
        select: {
          id: true,
          firstName: true,
          lastName: true,
          email: true,
          filiere: true,
          annee: true,
        },
      }),
      prisma.chatMessage.findMany({
        where: { studentId },
        orderBy: { createdAt: "desc" },
        take: 10,
      }),
      prisma.attestationRequest.findMany({
        where: { studentId },
        orderBy: { createdAt: "desc" },
        take: 5,
      }),
    ])

    if (!student) {
      throw new Error("Student not found")
    }

    return {
      student: {
        id: student.id,
        firstName: student.firstName,
        lastName: student.lastName,
        email: student.email,
        filiere: student.filiere,
        annee: student.annee,
      },
      recentMessages: recentMessages.reverse(),
      attestations,
    }
  }

  /**
   * Détecte l'intention de la question
   */
  private static detectIntent(question: string): string {
    // Salutations
    if (
      question.match(/\b(bonjour|salut|bonsoir|hello|hi|hey)\b/) ||
      question.length < 10
    ) {
      return "greeting"
    }

    // Demandes d'attestation
    if (
      question.match(
        /\b(attestation|générer|créer|demander|obtenir|télécharger|avoir besoin|besoin d'?une attestation)\b/
      )
    ) {
      return "attestation_request"
    }

    // Statut des attestations
    if (
      question.match(
        /\b(statut|état|où en est|avancement|prête|terminée|en cours)\b/
      ) &&
      question.match(/\b(attestation|document)\b/)
    ) {
      return "attestation_status"
    }

    // Téléchargement
    if (
      question.match(
        /\b(télécharger|téléchargement|récupérer|obtenir|download|télécharger mon)\b/
      )
    ) {
      return "attestation_download"
    }

    // Informations étudiant
    if (
      question.match(
        /\b(mes informations|mon profil|qui suis-je|mon compte|mes données)\b/
      )
    ) {
      return "student_info"
    }

    // Informations académiques
    if (
      question.match(
        /\b(filière|année|niveau|programme|formation|études|scolarité)\b/
      )
    ) {
      return "academic_info"
    }

    // Inscription
    if (
      question.match(
        /\b(inscription|s'inscrire|inscrire|prochaine inscription|semestre|rentrée)\b/
      )
    ) {
      return "inscription"
    }

    // Notes
    if (question.match(/\b(note|notes|moyenne|bulletin|relevé|résultat)\b/)) {
      return "notes"
    }

    // Documents
    if (
      question.match(
        /\b(document|documents|mes documents|fichier|fichiers)\b/
      )
    ) {
      return "documents"
    }

    // Aide
    if (
      question.match(
        /\b(aide|help|assistance|que puis-je|comment|quoi faire|que faire)\b/
      )
    ) {
      return "help"
    }

    return "unknown"
  }

  /**
   * Gère les salutations
   */
  private static handleGreeting(context: ConversationContext): AIResponse {
    const greetings = [
      `Bonjour ${context.student.firstName} 👋 ! Je suis votre Assistant Scolarité. Comment puis-je vous aider aujourd'hui ?`,
      `Salut ${context.student.firstName} ! Je suis là pour vous assister avec vos questions administratives. Que souhaitez-vous savoir ?`,
      `Bonjour ${context.student.firstName} ! Je peux vous aider avec vos attestations, vos documents, vos inscriptions et bien plus encore.`,
    ]

    return {
      answer: greetings[Math.floor(Math.random() * greetings.length)],
      suggestedActions: [
        "Générer une attestation",
        "Consulter mes documents",
        "Informations sur mon inscription",
      ],
    }
  }

  /**
   * Gère les demandes d'attestation
   */
  private static handleAttestationRequest(
    context: ConversationContext,
    question: string
  ): AIResponse {
    // Vérifier si l'étudiant a déjà des attestations
    const hasAttestations = context.attestations.length > 0

    if (question.match(/\b(générer|créer|nouvelle|nouveau)\b/)) {
      return {
        answer: `Parfait ! Je peux générer une nouvelle attestation de scolarité pour vous. Voulez-vous que je procède à la génération maintenant ? Vous pouvez utiliser le bouton "Générer mon attestation" dans le panneau "Mes Documents".`,
        shouldCreateAttestation: true,
        suggestedActions: ["Générer l'attestation maintenant"],
      }
    }

    return {
      answer: `Je peux vous aider à générer une attestation de scolarité. ${
        hasAttestations
          ? `Vous avez déjà ${context.attestations.length} attestation(s) dans votre espace.`
          : "C'est votre première attestation."
      } Pour générer une nouvelle attestation, utilisez le bouton "Générer mon attestation" dans le panneau "Mes Documents" sur votre tableau de bord.`,
      suggestedActions: ["Générer une attestation", "Voir mes attestations existantes"],
    }
  }

  /**
   * Gère les questions sur le statut des attestations
   */
  private static handleAttestationStatus(
    context: ConversationContext
  ): AIResponse {
    if (context.attestations.length === 0) {
      return {
        answer: `Vous n'avez pas encore d'attestation générée. Je peux vous aider à en créer une. Voulez-vous que je génère votre première attestation ?`,
        suggestedActions: ["Générer une attestation"],
      }
    }

    const recent = context.attestations[0]
    const statusText =
      recent.status === "TERMINEE" || recent.status === "Terminée"
        ? "terminée et prête à être téléchargée"
        : "en cours de préparation"

    return {
      answer: `Votre attestation la plus récente a été créée le ${new Date(
        recent.createdAt
      ).toLocaleDateString("fr-FR", {
        day: "numeric",
        month: "long",
        year: "numeric",
      })} et elle est ${statusText}. ${
        context.attestations.length > 1
          ? `Vous avez au total ${context.attestations.length} attestation(s).`
          : ""
      } Vous pouvez les consulter dans le panneau "Mes Documents".`,
      suggestedActions: ["Voir toutes mes attestations"],
    }
  }

  /**
   * Gère les demandes de téléchargement
   */
  private static handleAttestationDownload(
    context: ConversationContext
  ): AIResponse {
    if (context.attestations.length === 0) {
      return {
        answer: `Vous n'avez pas encore d'attestation à télécharger. Je peux vous aider à en générer une.`,
        suggestedActions: ["Générer une attestation"],
      }
    }

    const available = context.attestations.filter(
      (a) => a.status === "TERMINEE" || a.status === "Terminée",
    )

    if (available.length === 0) {
      return {
        answer: `Vos attestations sont en cours de préparation. Elles seront disponibles prochainement.`,
      }
    }

    const lines = available.map((a) => {
      const date = new Date(a.createdAt).toLocaleDateString("fr-FR")
      return `• [Télécharger attestation du ${date}](/api/attestations/${a.id}/download)`
    })

    return {
      answer: `Vous avez ${available.length} attestation(s) disponible(s) au téléchargement :\n${lines.join("\n")}`,
      suggestedActions: ["Télécharger mes attestations"],
    }
  }

  /**
   * Gère les questions sur les informations de l'étudiant
   */
  private static handleStudentInfo(context: ConversationContext): AIResponse {
    return {
      answer: `Voici vos informations :\n\n👤 **Nom complet** : ${context.student.firstName} ${context.student.lastName}\n📧 **Email** : ${context.student.email}\n🎓 **Filière** : ${context.student.filiere}\n📚 **Année** : ${context.student.annee}\n\nSouhaitez-vous modifier certaines informations ou avez-vous d'autres questions ?`,
      suggestedActions: ["Consulter mes documents", "Générer une attestation"],
    }
  }

  /**
   * Gère les questions académiques
   */
  private static handleAcademicInfo(context: ConversationContext): AIResponse {
    return {
      answer: `Vous êtes inscrit en **${context.student.filiere}** en **${context.student.annee}**. 

Pour toute question concernant :
- 📋 Votre programme d'études
- 📝 Vos cours et matières
- 🎯 Les modalités d'évaluation
- 📅 Le calendrier académique

Je vous recommande de contacter directement le secrétariat de votre filière ou de consulter le portail étudiant officiel.`,
      suggestedActions: ["Générer une attestation", "Consulter mes documents"],
    }
  }

  /**
   * Gère les questions sur l'inscription
   */
  private static handleInscription(_context: ConversationContext): AIResponse {
    return {
      answer: `Pour les inscriptions et réinscriptions :

📅 **Prochaines inscriptions** : Les inscriptions pour le prochain semestre ouvriront généralement en juillet pour la rentrée de septembre.

📋 **Documents nécessaires** :
- Attestation de scolarité (que je peux générer pour vous)
- Relevé de notes
- Pièce d'identité
- Photo d'identité

💡 **Conseil** : Préparez vos documents dès maintenant pour éviter les retards. Je peux vous aider à générer votre attestation de scolarité si nécessaire.`,
      suggestedActions: ["Générer une attestation", "Consulter mes documents"],
    }
  }

  /**
   * Gère les questions sur les notes
   */
  private static handleNotes(_context: ConversationContext): AIResponse {
    return {
      answer: `Pour consulter vos notes et relevés de notes :

📊 **Relevés de notes** : Vous pouvez les consulter dans votre espace étudiant ou les demander au secrétariat.

📈 **Bulletins** : Les bulletins sont généralement disponibles à la fin de chaque semestre.

💡 **Note** : Je peux vous aider à générer une attestation de scolarité qui peut être nécessaire pour certaines démarches liées aux notes.

Pour des informations détaillées sur vos notes spécifiques, je vous recommande de contacter directement le secrétariat de votre filière.`,
      suggestedActions: ["Générer une attestation", "Consulter mes documents"],
    }
  }

  /**
   * Gère les questions sur les documents
   */
  private static handleDocuments(context: ConversationContext): AIResponse {
    const count = context.attestations.length

    let documentsList = "Aucun document pour le moment."
    if (count > 0) {
      documentsList = context.attestations
        .map(
          (att, idx) =>
            `📄 ${idx + 1}. Attestation du ${new Date(att.createdAt).toLocaleDateString("fr-FR")} - Statut : ${att.status}`
        )
        .join("\n")
    }

    return {
      answer: `Vous avez actuellement **${count} document(s)** dans votre espace :

${documentsList}

Vous pouvez :
- 📝 Générer de nouvelles attestations
- 📥 Télécharger vos documents existants
- 📋 Consulter l'historique de vos documents

Tout cela est disponible dans le panneau "Mes Documents" sur votre tableau de bord.`,
      suggestedActions: ["Générer une attestation", "Télécharger mes documents"],
    }
  }

  /**
   * Gère les demandes d'aide
   */
  private static handleHelp(): AIResponse {
    return {
      answer: `Je suis votre Assistant Scolarité ! Je peux vous aider avec :

✅ **Génération d'attestations** : Je peux créer vos attestations de scolarité
📄 **Gestion de documents** : Consultez et téléchargez vos documents
📋 **Informations académiques** : Questions sur votre filière, année, etc.
📝 **Inscriptions** : Informations sur les prochaines inscriptions
❓ **Questions générales** : Posez-moi n'importe quelle question administrative

**Comment utiliser** :
- Posez-moi simplement vos questions en langage naturel
- Utilisez les boutons d'action suggérés pour des actions rapides
- Consultez le panneau "Mes Documents" pour gérer vos attestations

Que souhaitez-vous faire aujourd'hui ?`,
      suggestedActions: [
        "Générer une attestation",
        "Voir mes documents",
        "Informations sur mon inscription",
      ],
    }
  }

  /**
   * Gère les questions générales
   */
  private static handleGeneralQuestion(
    context: ConversationContext,
    question: string
  ): AIResponse {
    // Réponses intelligentes basées sur des mots-clés
    const responses: Array<{ keywords: RegExp[]; answer: string }> = [
      {
        keywords: [/\b(merci|thank|thanks)\b/],
        answer: `De rien ${context.student.firstName} ! N'hésitez pas si vous avez d'autres questions. Je suis là pour vous aider ! 😊`,
      },
      {
        keywords: [/\b(au revoir|bye|à bientôt|goodbye)\b/],
        answer: `Au revoir ${context.student.firstName} ! Bonne journée et n'hésitez pas à revenir si vous avez besoin d'aide ! 👋`,
      },
      {
        keywords: [/\b(horaires|heures|ouvert|fermé)\b/],
        answer: `Les horaires du secrétariat sont généralement du lundi au vendredi, de 9h à 17h. Pour des informations précises, je vous recommande de contacter directement le secrétariat de votre filière.`,
      },
      {
        keywords: [/\b(contact|téléphone|email|adresse)\b/],
        answer: `Pour contacter le secrétariat, vous pouvez utiliser votre email étudiant (${context.student.email}) ou consulter le portail étudiant officiel pour les coordonnées complètes du secrétariat de votre filière.`,
      },
      {
        keywords: [/\b(urgence|urgent|rapide|vite)\b/],
        answer: `Je comprends que c'est urgent. Pour les demandes urgentes, je vous recommande de contacter directement le secrétariat par téléphone ou de vous rendre sur place. En attendant, je peux vous aider à générer rapidement une attestation si nécessaire.`,
      },
    ]

    // Chercher une réponse correspondante
    for (const response of responses) {
      if (response.keywords.some((keyword) => keyword.test(question))) {
        return { answer: response.answer }
      }
    }

    // Réponse par défaut intelligente
    return {
      answer: `Je comprends votre question. En tant qu'assistant du service scolarité, je peux vous aider avec :

- La génération et gestion de vos attestations
- Les informations sur votre parcours académique (${context.student.filiere}, ${context.student.annee})
- Les démarches administratives
- Les questions sur les inscriptions

Pouvez-vous préciser votre demande ? Par exemple :
- "Comment générer une attestation ?"
- "Où sont mes documents ?"
- "Informations sur mon inscription"

Ou utilisez le panneau "Mes Documents" pour des actions directes.`,
      suggestedActions: ["Générer une attestation", "Voir mes documents", "Aide"],
    }
  }
}
