/**
 * Service d'IA Expert Avancé pour l'Assistant Scolarité
 * 
 * Version améliorée avec :
 * - Base de connaissances étendue (professeurs, étudiants, cours, etc.)
 * - Meilleure compréhension contextuelle
 * - Gestion d'erreurs robuste
 * - Performance optimisée
 * - Architecture modulaire et maintenable
 */

// import { prisma } from "@/lib/db" // Unused - using direct Prisma calls where needed
// import type { Student as PrismaStudent, AttestationRequest, ChatMessage } from "@/lib/types" // Unused for now
import {
  normalizeText,
  fuzzyScore,
  prepareQuestion,
  tokenize,
} from "@/lib/text-utils"
import { logger } from "@/lib/logger"
import {
  ASSISTANT_SITE_ALIGNMENT_RULES_FR,
  STUDENT_PORTAL_SITE_REFERENCE_FR,
} from "@/ai/portal-guides"

/**
 * Type d'utilisateur détecté
 */
export type UserType = "student" | "teacher" | "staff" | "admin"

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
  | "PROFESSOR_INFO"
  | "COURSE_INFO"
  | "STUDENT_INFO"
  | "ACADEMIC_ADVICE"
  | "HELP"
  | "PORTAL_GUIDE"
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
  entities?: {
    professorName?: string
    courseName?: string
    studentName?: string
    filiere?: string
    annee?: string
  }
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
 * Type pour le contexte étudiant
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
 * Version améliorée avec connaissances étendues
 */
export const systemPrompt = `
Tu es l'assistant officiel de la plateforme BoToSchool pour l'établissement scolaire. Tu es un assistant IA avancé, intelligent et réfléchi, capable de comprendre le contexte, de raisonner et de fournir des réponses complètes et pertinentes à TOUTES les questions.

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

INFORMATIONS SUR LES PROFESSEURS :
- Coordonnées des professeurs (email, bureau, horaires de disponibilité)
- Matières enseignées par chaque professeur
- Planning des cours et disponibilités
- Conseils pour contacter les professeurs
- Informations sur les encadrants de PFE

INFORMATIONS SUR LES COURS :
- Contenu des cours et programmes
- Horaires et salles de cours
- Modalités d'évaluation
- Ressources pédagogiques
- Prérequis et objectifs d'apprentissage

INFORMATIONS SUR LES ÉTUDIANTS :
- Procédures d'inscription et réinscription
- Règlement des études
- Droits et devoirs des étudiants
- Services disponibles (bibliothèque, laboratoires, etc.)
- Opportunités (stages, échanges, etc.)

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
- Base-toi sur les pratiques standard des écoles d'ingénieurs marocaines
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

🛠️ OUTILS (function calling — à utiliser dès que pertinent)
- **explainPortalFeature** : comment naviguer / faire une action sur le site (rubrique : attestations, notes, absences, orientation, transport, etc.).
- **getPortalOverview** : présentation générale du portail BoToSchool.
- **listPortalSections** : liste des menus disponibles.
- **getStudentAbsencesSummary** / **getStudentGradesSummary** : données personnelles récentes.
- **getAttestationStatus** / **createAttestationRequest** : suivre ou créer une attestation.
- **searchFAQ** : procédures dans la base FAQ.
- Après un guide : réponds en étapes numérotées claires ; n'affiche pas de JSON brut.

✅ PRINCIPE FONDAMENTAL
Tu dois répondre à TOUTES les questions de manière utile, même si :
- La question est mal formulée → Reformule et réponds
- La question est hors domaine → Trouve un angle utile
- Tu n'es pas sûr → Utilise ton raisonnement et propose des pistes
- La question est personnelle → Réponds avec bienveillance et redirige si nécessaire

Tu es un assistant de niveau GPT-5.2 : intelligent, réfléchi, complet et toujours utile.

${ASSISTANT_SITE_ALIGNMENT_RULES_FR}

${STUDENT_PORTAL_SITE_REFERENCE_FR}
`

/**
 * Entrée de la base de connaissances FAQ
 */
type FAQEntry = {
  role: "student" | "teacher" | "staff" | "admin" | "both"
  patterns: string[] // Mots-clés pour matcher la question
  answer: string // Réponse structurée
  category: string // Catégorie pour le debug
  priority?: number // Priorité pour le matching (plus élevé = plus prioritaire)
}

/**
 * Base de connaissances FAQ - Fallback local intelligent
 * Version étendue avec informations sur professeurs, cours, étudiants, etc.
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
    priority: 10,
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

  // ========== INFORMATIONS SUR LES PROFESSEURS ==========
  {
    role: "both",
    patterns: [
      "professeur",
      "prof",
      "enseignant",
      "coordonnées professeur",
      "contact professeur",
      "email professeur",
      "bureau professeur",
      "horaires professeur",
      "disponibilité professeur",
      "matière professeur",
      "cours professeur",
      "encadrant",
      "encadrant pfe",
    ],
    category: "professors",
    priority: 9,
    answer: `Pour obtenir des informations sur les professeurs :

📧 **Coordonnées :**
- Les coordonnées des professeurs sont disponibles sur le portail étudiant
- Section "Annuaire des enseignants" ou "Contacts"
- Vous pouvez également contacter le secrétariat de votre filière

📅 **Horaires de disponibilité :**
- Les professeurs ont généralement des heures de permanence
- Consultez le planning sur le portail ou demandez au secrétariat
- Envoyez un email pour prendre rendez-vous si nécessaire

📚 **Matières enseignées :**
- Consultez votre emploi du temps pour voir les professeurs de chaque matière
- Le portail étudiant liste les enseignants par filière et matière
- Contactez le secrétariat pédagogique pour plus d'informations

🎓 **Encadrants de PFE :**
- La liste des encadrants est disponible au service des stages
- Contactez votre responsable de filière pour l'attribution d'un encadrant
- Les encadrants sont généralement des professeurs de votre spécialité

💡 **Conseil :** Pour toute question spécifique sur un professeur, contactez le secrétariat de votre filière.`,
  },

  // ========== INFORMATIONS SUR LES COURS ==========
  {
    role: "both",
    patterns: [
      "cours",
      "matière",
      "module",
      "programme cours",
      "contenu cours",
      "horaire cours",
      "salle cours",
      "planning cours",
      "emploi du temps",
      "evaluation",
      "modalités evaluation",
      "ressources pédagogiques",
      "prérequis",
    ],
    category: "courses",
    priority: 9,
    answer: `Pour obtenir des informations sur les cours :

📚 **Programmes et contenus :**
- Les programmes détaillés sont disponibles sur le portail étudiant
- Section "Mes cours" ou "Programmes pédagogiques"
- Contactez votre responsable de filière pour les détails spécifiques

📅 **Horaires et salles :**
- Consultez votre emploi du temps sur le portail étudiant
- Les modifications sont communiquées par email
- En cas de changement, contactez le secrétariat pédagogique

📝 **Modalités d'évaluation :**
- Chaque cours a ses propres modalités (CC, examen, projet, etc.)
- Consultez le règlement des études
- Contactez directement votre professeur pour les détails

📖 **Ressources pédagogiques :**
- Documents disponibles sur la plateforme pédagogique
- Bibliothèque pour les ouvrages de référence
- Support de cours généralement fourni par les professeurs

🎯 **Prérequis :**
- Consultez le programme de votre filière
- Les prérequis sont indiqués dans la fiche de chaque module
- Contactez le responsable pédagogique si vous avez des questions

💡 Pour des informations précises sur un cours spécifique, contactez le professeur concerné ou le secrétariat pédagogique.`,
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
    priority: 8,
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
      "comment justifier",
      "justifier une absence",
      "justifier absence examen",
      "comment justifier absence",
      "justifier absence à examen",
    ],
    category: "absences",
    priority: 8,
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
    priority: 8,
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
    role: "both",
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
    priority: 7,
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
    priority: 8,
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
    priority: 9,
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
    priority: 8,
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
    priority: 7,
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

  // ========== QUESTIONS GÉNÉRALES (Both) - Salutations ==========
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
      "ca va",
      "ça va",
      "comment allez vous",
      "comment allez-vous",
      "comment vas tu",
      "comment tu vas",
      "comment ca va",
      "comment ça va",
    ],
    category: "greeting",
    priority: 5,
    answer: `Bonjour ! 👋 Ça va très bien, merci ! Je suis votre Assistant Scolarité. Comment puis-je vous aider aujourd'hui ?`,
  },
  
  // ========== EXPRESSIONS COURANTES - "Je ne sais pas" ==========
  {
    role: "both",
    patterns: [
      "je sais pas",
      "je ne sais pas",
      "je sais pas quoi",
      "je ne sais pas quoi",
      "je sais pas comment",
      "je ne sais pas comment",
      "je sais pas ou",
      "je ne sais pas où",
      "je sais pas quoi faire",
      "je ne sais pas quoi faire",
      "jsp",
      "help me",
      "aidez moi",
      "aidez-moi",
      "aide moi",
      "aide-moi",
    ],
    category: "help",
    priority: 7,
    answer: `Pas de souci ! 😊 Je suis là pour vous aider. 

Voici ce que je peux faire pour vous :

📋 **Pour les étudiants :**
• Générer une attestation de scolarité
• Consulter vos notes et relevés
• Justifier une absence
• S'inscrire ou se réinscrire
• Informations sur le PFE et les stages
• Calendrier académique
• Informations sur les cours et professeurs

👨‍🏫 **Pour les enseignants :**
• Saisir les notes
• Gérer les groupes et cours
• Informations sur les procédures de jury

💡 **Comment procéder :**
Dites-moi simplement ce que vous souhaitez faire ou posez-moi une question précise. Par exemple :
- "Comment générer une attestation ?"
- "Quand sont les examens ?"
- "Comment justifier une absence ?"

Que souhaitez-vous faire ?`,
  },
  
  // ========== DEMANDE D'AIDE GÉNÉRALE (Both) ==========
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
    priority: 6,
    answer: `Je suis votre Assistant Scolarité ! 👋

Je peux vous aider avec :

✅ **Pour les étudiants :**
• Génération d'attestations de scolarité
• Informations sur les inscriptions et réinscriptions
• Justificatifs d'absence
• Consultation des notes et relevés
• Calendrier académique
• PFE et stages
• Informations sur les professeurs et cours
• Orientation académique

✅ **Pour les enseignants :**
• Saisie des notes
• Gestion des groupes et cours
• Jury et délibérations
• Planning et emploi du temps
• Informations sur les étudiants

📋 **Comment utiliser :**
- Posez-moi simplement vos questions en langage naturel
- Je vous guiderai avec des réponses structurées et pratiques
- Pour des actions directes, utilisez les panneaux du tableau de bord

Que souhaitez-vous savoir ?`,
  },
]

/**
 * Normalise une question pour le matching
 */
function normalizeQuestion(question: string): string {
  return question
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/\s+/g, " ")
    .trim()
}

/**
 * Calcule un score de similarité entre une question et des patterns
 */
function calculateMatchScore(
  normalizedQuestion: string,
  patterns: string[],
  priority: number = 1
): number {
  let bestScore = 0
  let matches = 0
  let fallbackScore = 0
  let exactMatch = false

  for (const pattern of patterns) {
    const normalizedPattern = normalizeText(pattern)
    
    // Match exact (même après normalisation)
    if (normalizedQuestion === normalizedPattern) {
      exactMatch = true
      bestScore = 1.0 * (priority / 10)
      matches++
      continue
    }
    
    // Match contient le pattern complet
    if (normalizedQuestion.includes(normalizedPattern) || normalizedPattern.includes(normalizedQuestion)) {
      exactMatch = true
      const containmentScore = Math.min(
        normalizedPattern.length / Math.max(normalizedQuestion.length, 1),
        0.9
      ) * (priority / 10)
      bestScore = Math.max(bestScore, containmentScore)
      matches++
      continue
    }
    
    // Fuzzy matching
    const fuzzy = fuzzyScore(normalizedQuestion, normalizedPattern)
    
    if (fuzzy > 0.5) {  // Seuil baissé de 0.6 à 0.5
      matches++
      const weightedScore = fuzzy * (0.5 + normalizedPattern.length / 200) * (priority / 10)
      bestScore = Math.max(bestScore, weightedScore)
    } else if (normalizedQuestion.includes(normalizedPattern) || normalizedPattern.includes(normalizedQuestion.substring(0, Math.min(normalizedPattern.length + 5, normalizedQuestion.length)))) {
      matches++
      fallbackScore += (normalizedPattern.length / 100) * (priority / 10)
    }
    
    // Vérifier si des mots du pattern sont dans la question
    const patternWords = normalizedPattern.split(/\s+/).filter(w => w.length > 2)
    const questionWords = normalizedQuestion.split(/\s+/)
    const commonWords = patternWords.filter(pw => questionWords.some(qw => qw.includes(pw) || pw.includes(qw)))
    
    if (commonWords.length > 0) {
      const wordMatchScore = (commonWords.length / Math.max(patternWords.length, 1)) * 0.4 * (priority / 10)
      bestScore = Math.max(bestScore, wordMatchScore)
      matches++
    }
  }

  const finalScore = Math.max(bestScore, fallbackScore)

  // Bonus pour multiple matches
  if (matches > 1) {
    return Math.min(finalScore + matches * 0.15, 1.0)
  }
  
  // Bonus pour match exact
  if (exactMatch) {
    return Math.min(finalScore + 0.2, 1.0)
  }

  return Math.min(finalScore, 1.0)
}

/**
 * Détecte le type d'utilisateur à partir de la question
 */
export function detectUserType(
  question: string,
  providedType?: UserType
): UserType {
  if (providedType) {
    return providedType
  }

  const normalized = normalizeQuestion(question)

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

  let teacherScore = 0
  let studentScore = 0

  teacherIndicators.forEach((indicator) => {
    if (normalized.includes(indicator)) {
      teacherScore += indicator.length
    }
  })

  studentIndicators.forEach((indicator) => {
    if (normalized.includes(indicator)) {
      studentScore += indicator.length
    }
  })

  if (teacherScore > studentScore && teacherScore > 0) {
    return "teacher"
  }

  if (studentScore > 0) {
    return "student"
  }

  return "student"
}

/**
 * Trouve la meilleure réponse FAQ avec fuzzy matching robuste
 */
export function findBestFaqMatch(
  question: string,
  userType: UserType
): FaqMatchResult {
  const prepared = prepareQuestion(question)
  const normalized = prepared.normalized
  let bestMatch: FAQEntry | null = null
  let bestScore = 0

  const HIGH_CONFIDENCE_THRESHOLD = 0.5  // Baissé de 0.7 à 0.5
  const LOW_CONFIDENCE_THRESHOLD = 0.25  // Baissé de 0.4 à 0.25 pour accepter plus de matches

  for (const entry of KNOWLEDGE_BASE) {
    if (entry.role !== "both" && entry.role !== userType) {
      continue
    }

    const patternScore = calculateMatchScore(normalized, entry.patterns, entry.priority || 1)
    const categoryScore = fuzzyScore(normalized, entry.category)
    
    // Vérifier aussi si la question contient directement un pattern (match exact partiel)
    const hasDirectMatch = entry.patterns.some(pattern => {
      const normalizedPattern = normalizeText(pattern)
      return normalized.includes(normalizedPattern) || normalizedPattern.includes(normalized.substring(0, 20))
    })
    
    // Bonus si match direct trouvé
    const directMatchBonus = hasDirectMatch ? 0.3 : 0
    
    const combinedScore = Math.min(
      patternScore * 0.6 + categoryScore * 0.2 + directMatchBonus * 0.2,
      1.0
    )

    if (combinedScore > bestScore) {
      bestScore = combinedScore
      bestMatch = entry
    }
  }

  let confidence: "high" | "medium" | "low" = "low"
  if (bestScore >= HIGH_CONFIDENCE_THRESHOLD) {
    confidence = "high"
  } else if (bestScore >= LOW_CONFIDENCE_THRESHOLD) {
    confidence = "medium"
  }

  // Accepter même les matches de faible confiance si on a trouvé quelque chose
  if (bestScore < LOW_CONFIDENCE_THRESHOLD && bestMatch) {
    // Si on a un match mais score faible, l'accepter quand même si c'est le meilleur
    if (bestScore > 0.15) {  // Seuil minimum absolu
      return {
        entry: bestMatch,
        score: bestScore,
        confidence: "low",
      }
    }
  }

  if (bestScore < LOW_CONFIDENCE_THRESHOLD && !bestMatch) {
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
 * Analyse l'intention de la question avec détection avancée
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
  const entities: AnalyzedIntent["entities"] = {}

  // Détection d'urgence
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

  // Détection professeur
  if (normalized.match(/\b(professeur|prof|enseignant|encadrant)\b/)) {
    intent = "PROFESSOR_INFO"
    confidence = 0.8
    keywords.push("professeur")
    
    // Extraction du nom du professeur (simple)
    const profMatch = normalized.match(/\b(professeur|prof)\s+([a-z]+)/i)
    if (profMatch) {
      entities.professorName = profMatch[2]
    }
  }

  // Détection cours
  if (normalized.match(/\b(cours|matière|module|programme)\b/)) {
    intent = "COURSE_INFO"
    confidence = 0.8
    keywords.push("cours")
  }

  // Détection FAQ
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

  if (faqMatches > 0 && !isUrgent && intent === "OTHER") {
    intent = "FAQ"
    confidence = Math.min(0.7 + faqMatches * 0.1, 0.95)
  }

  // Navigation portail / « comment ça marche »
  if (
    normalized.match(
      /\b(portail|site|menu|dashboard|tableau de bord|ou trouver|où trouver|comment faire|comment ca marche|comment ça marche|cliquer|bouton|rubrique|section|naviguer|utiliser botoschool)\b/,
    )
  ) {
    intent = "PORTAL_GUIDE"
    confidence = 0.85
    needsAction = true
    keywords.push("portail")
  }

  // Détection INFORMATION
  if (normalized.match(/\b(comment|quand|où|ou|pourquoi|combien|qui|quoi|koi)\b/)) {
    if (intent === "OTHER") {
      intent = "INFORMATION"
      confidence = 0.7
    }
    if (intent === "INFORMATION" && normalized.match(/\b(comment|ou|où)\b/)) {
      intent = "PORTAL_GUIDE"
      confidence = Math.max(confidence, 0.75)
      needsAction = true
    }
    keywords.push("information")
  }

  // Détection PROCEDURE
  if (normalized.match(/\b(étapes|etapes|procédure|procedure|processus|faire|créer|creer|générer|generer|obtenir)\b/)) {
    if (intent === "OTHER" || intent === "INFORMATION") {
      intent = "PROCEDURE"
      confidence = 0.75
    }
    keywords.push("procedure")
  }

  // Détection DEADLINES
  if (normalized.match(/\b(délai|delai|date limite|deadline|avant|jusqu|jusque|échéance|echeance)\b/)) {
    if (intent === "OTHER") {
      intent = "DEADLINES"
      confidence = 0.8
    }
    keywords.push("deadline")
  }

  // Détection TECH_SUPPORT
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

  // Détection ADMIN_SUPPORT
  if (normalized.match(/\b(administratif|admin|secrétariat|secretariat|contact|contacter|adresse|téléphone|telephone|email)\b/)) {
    if (intent === "OTHER") {
      intent = "ADMIN_SUPPORT"
      confidence = 0.75
    }
    keywords.push("admin")
  }

  // Détection GRATITUDE
  if (normalized.match(/\b(merci|remercier|remercie|apprécie|apprecie|thanks|thank you|thx)\b/)) {
    intent = "GRATITUDE"
    confidence = 0.95
    keywords.push("gratitude")
  }

  // Détection SMALL_TALK
  if (normalized.match(/\b(bonjour|bonsoir|salut|hello|hi|hey|ça va|ca va|comment allez|comment allez-vous|comment tu vas|comment vas tu)\b/)) {
    if (intent === "OTHER" && tokens.length <= 4) {
      intent = "SMALL_TALK"
      confidence = 0.9
      keywords.push("small_talk")
    }
  }
  
  // Détection "JE SAIS PAS" / Demande d'aide générale
  if (normalized.match(/\b(je sais pas|je ne sais pas|jsp|je sais pas quoi|je ne sais pas quoi|je sais pas comment|je ne sais pas comment|help me|aidez moi|aidez-moi|aide moi|aide-moi)\b/)) {
    if (intent === "OTHER" || intent === "SMALL_TALK") {
      intent = "HELP"
      confidence = 0.95
      keywords.push("help", "assistance")
    }
  }

  return {
    intent,
    confidence,
    isUrgent,
    language,
    keywords,
    needsAction,
    entities: Object.keys(entities).length > 0 ? entities : undefined,
  }
}

/**
 * Génère une réponse générique intelligente
 */
function generateGenericAnswer(userType: UserType, question?: string): string {
  if (!question) {
    return generateGenericAnswer(userType, "aide")
  }
  
  const analyzedIntent = analyzeQuestionIntent(question)
  
  if (userType === "teacher") {
    return generateTeacherGenericAnswer(analyzedIntent, question)
  }

  return generateStudentGenericAnswer(analyzedIntent, question)
}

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

  const normalized = normalizeText(question)
  const tokens = tokenize(question)
  const keywords = analysis.keywords.length > 0 ? analysis.keywords : tokens.slice(0, 5)
  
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
  const normalized = normalizeText(question)
  
  // Détection spécifique pour "ça va" / salutations
  if (normalized.match(/\b(ca va|ça va|comment allez|comment allez-vous|comment tu vas|comment vas tu)\b/) && normalized.length <= 15) {
    return `Ça va très bien, merci ! 😊 Je suis votre Assistant Scolarité. 

Comment puis-je vous aider aujourd'hui ? Je peux vous aider avec :
• Génération d'attestations de scolarité
• Consultation de vos notes
• Justificatifs d'absence
• Inscriptions et réinscriptions
• Informations sur le PFE et stages
• Calendrier académique

Que souhaitez-vous faire ?`
  }
  
  // Détection spécifique pour "je sais pas"
  if (normalized.match(/\b(je sais pas|je ne sais pas|jsp|je sais pas quoi|je ne sais pas quoi|je sais pas comment|je ne sais pas comment|help me|aidez moi|aidez-moi)\b/)) {
    return `Pas de souci ! 😊 Je suis là pour vous aider. 

Voici ce que je peux faire pour vous :

📋 **Services disponibles :**
• **Générer une attestation de scolarité** - Disponible immédiatement dans "Mes Documents"
• **Consulter vos notes** - Accédez à vos relevés de notes en ligne
• **Justifier une absence** - Déposez votre justificatif pour un examen
• **S'inscrire ou se réinscrire** - Suivez les procédures d'inscription
• **Informations PFE/Stages** - Dates, procédures, documents nécessaires
• **Calendrier académique** - Dates importantes de l'année
• **Informations sur les cours** - Emploi du temps, professeurs

💡 **Comment procéder :**
Dites-moi simplement ce que vous souhaitez faire. Par exemple :
- "Comment générer une attestation ?"
- "Quand sont les examens ?"
- "Comment justifier une absence ?"
- "Quelles sont les dates du PFE ?"

Que souhaitez-vous faire aujourd'hui ?`
  }
  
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

  const tokens = tokenize(question)
  const keywords = analysis.keywords.length > 0 ? analysis.keywords : tokens.slice(0, 5)
  
  const subjectKeywords = [
    { keywords: ["attestation", "certificat", "document"], subject: "attestation" },
    { keywords: ["inscription", "reinscription", "inscrire", "sinscrire"], subject: "inscription" },
    { keywords: ["absence", "justificatif", "justifier", "excuse"], subject: "absence" },
    { keywords: ["note", "notes", "releve", "bulletin", "moyenne"], subject: "notes" },
    { keywords: ["calendrier", "date", "examen", "deliberation"], subject: "calendrier" },
    { keywords: ["pfe", "stage", "projet"], subject: "pfe" },
    { keywords: ["rattrapage", "rattraper", "examen"], subject: "rattrapage" },
    { keywords: ["professeur", "prof", "enseignant"], subject: "professeur" },
    { keywords: ["cours", "matiere", "module"], subject: "cours" },
  ]
  
  let detectedSubject: string | null = null
  for (const { keywords: subjectKeys, subject } of subjectKeywords) {
    if (subjectKeys.some(key => normalized.includes(key))) {
      detectedSubject = subject
      break
    }
  }
  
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
  
  if (detectedSubject === "professeur") {
    return `Je comprends que vous avez une question sur les professeurs. Voici ce que je peux vous dire :

👨‍🏫 **Informations sur les professeurs :**
• Coordonnées disponibles sur le portail étudiant (section "Annuaire")
• Horaires de permanence consultables au secrétariat
• Email pour prendre rendez-vous
• Matières enseignées par chaque professeur

💡 **Pour contacter un professeur :**
1. Consultez l'annuaire sur le portail étudiant
2. Envoyez un email pour prendre rendez-vous
3. Consultez les horaires de permanence au secrétariat

Si vous cherchez un professeur spécifique, précisez son nom ou sa matière et je pourrai vous donner plus de détails !`
  }
  
  if (detectedSubject === "cours") {
    return `Je comprends que vous avez une question sur les cours. Voici ce que je peux vous dire :

📚 **Informations sur les cours :**
• Programmes détaillés disponibles sur le portail étudiant
• Horaires et salles dans votre emploi du temps
• Modalités d'évaluation par matière
• Ressources pédagogiques sur la plateforme

💡 **Pour obtenir des informations sur un cours :**
1. Consultez votre emploi du temps sur le portail
2. Contactez le professeur concerné pour les détails
3. Consultez le secrétariat pédagogique si nécessaire

Si vous avez une question sur un cours spécifique, précisez le nom du cours ou de la matière !`
  }
  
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
• Informations sur les professeurs et cours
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
 */
export function getLocalAssistantAnswer(
  question: string,
  userTypeGuess: UserType = "student"
): string {
  // normalized is computed but not used directly - findBestFaqMatch handles normalization internally
  const userType = detectUserType(question, userTypeGuess)
  const match = findBestFaqMatch(question, userType)

  if (match.entry) {
    if (process.env.NODE_ENV === "development") {
      logger.debug("[ai-assistant] Matched FAQ entry", { category: match.entry.category, role: match.entry.role })
    }
    return match.entry.answer
  }

  if (process.env.NODE_ENV === "development") {
    logger.debug("[ai-assistant] No match found, using intelligent generic answer", { userType })
  }
  return generateGenericAnswer(userType, question)
}

/**
 * Fonction de fallback améliorée avec contexte étudiant
 */
export function getFallbackAnswer({ question, detectedType }: {
  question: string
  detectedType: UserType
}): string {
  return getLocalAssistantAnswer(question, detectedType)
}

