/**
 * AI Tools - Function Calling
 *
 * Tools that the AI assistant can call to perform actions
 * Implements OpenAI function calling pattern
 */

import { prisma } from '@/lib/db'
import { logger } from '@/lib/logger'
import type { PortalFeatureKey } from '@/ai/portal-guides'
import {
  getPortalGuideForFeature,
  formatGuideForAssistant,
  resolvePortalFeatureKey,
} from '@/ai/portal-guides'
// import { NotFoundError } from './errors' // Unused for now

export interface ToolDefinition {
  name: string
  description: string
  parameters: {
    type: 'object'
    properties: Record<
      string,
      {
        type: string
        description: string
        enum?: string[]
      }
    >
    required?: string[]
  }
}

export interface ToolCall {
  name: string
  arguments: Record<string, any>
}

export interface ToolResult {
  success: boolean
  data?: any
  error?: string
}

/**
 * Get student profile tool
 */
export const getStudentProfileTool: ToolDefinition = {
  name: 'getStudentProfile',
  description: "Récupère le profil complet d'un étudiant (nom, filière, année, etc.)",
  parameters: {
    type: 'object',
    properties: {
      studentId: {
        type: 'number',
        description: "ID de l'étudiant",
      },
    },
    required: ['studentId'],
  },
}

export async function executeGetStudentProfile(
  studentId: number,
  requestingStudentId: number
): Promise<ToolResult> {
  try {
    // Security: Only allow students to access their own profile
    if (studentId !== requestingStudentId) {
      return {
        success: false,
        error: "Vous ne pouvez accéder qu'à votre propre profil",
      }
    }

    const student = await prisma.student.findUnique({
      where: { id: studentId },
      select: {
        id: true,
        firstName: true,
        lastName: true,
        email: true,
        filiere: true,
        annee: true,
        createdAt: true,
      },
    })

    if (!student) {
      return {
        success: false,
        error: 'Étudiant non trouvé',
      }
    }

    return {
      success: true,
      data: {
        name: `${student.firstName} ${student.lastName}`,
        email: student.email,
        filiere: student.filiere,
        annee: student.annee,
        memberSince: student.createdAt.toISOString(),
      },
    }
  } catch (error) {
    logger.error('[AI Tools] Error in getStudentProfile', error)
    return {
      success: false,
      error: 'Erreur lors de la récupération du profil',
    }
  }
}

/**
 * Get attestation status tool
 */
export const getAttestationStatusTool: ToolDefinition = {
  name: 'getAttestationStatus',
  description: "Récupère le statut des attestations d'un étudiant",
  parameters: {
    type: 'object',
    properties: {
      studentId: {
        type: 'number',
        description: "ID de l'étudiant",
      },
      status: {
        type: 'string',
        description: 'Filtrer par statut (optionnel)',
        enum: ['EN_COURS', 'TERMINEE', 'ANNULEE'],
      },
    },
    required: ['studentId'],
  },
}

export async function executeGetAttestationStatus(
  studentId: number,
  requestingStudentId: number,
  status?: string
): Promise<ToolResult> {
  try {
    // Security: Only allow students to access their own attestations
    if (studentId !== requestingStudentId) {
      return {
        success: false,
        error: "Vous ne pouvez accéder qu'à vos propres attestations",
      }
    }

    const where: any = { studentId }
    if (status) {
      where.status = status
    }

    const attestations = await prisma.attestationRequest.findMany({
      where,
      select: {
        id: true,
        status: true,
        createdAt: true,
        downloadUrl: true,
      },
      orderBy: { createdAt: 'desc' },
      take: 10,
    })

    const stats = {
      total: attestations.length,
      enCours: attestations.filter(a => a.status === 'EN_COURS').length,
      terminees: attestations.filter(a => a.status === 'TERMINEE').length,
      annulees: attestations.filter(a => a.status === 'ANNULEE').length,
    }

    return {
      success: true,
      data: {
        attestations: attestations.map(a => ({
          id: a.id,
          status: a.status,
          createdAt: a.createdAt.toISOString(),
          available: a.status === 'TERMINEE' && !!a.downloadUrl,
        })),
        statistics: stats,
      },
    }
  } catch (error) {
    logger.error('[AI Tools] Error in getAttestationStatus', error)
    return {
      success: false,
      error: 'Erreur lors de la récupération des attestations',
    }
  }
}

/**
 * Create attestation request tool
 */
export const createAttestationRequestTool: ToolDefinition = {
  name: 'createAttestationRequest',
  description: "Crée une demande d'attestation pour un étudiant",
  parameters: {
    type: 'object',
    properties: {
      studentId: {
        type: 'number',
        description: "ID de l'étudiant",
      },
      type: {
        type: 'string',
        description: "Type d'attestation",
        enum: ['scolarite', 'absence', 'releve'],
      },
    },
    required: ['studentId'],
  },
}

export async function executeCreateAttestationRequest(
  studentId: number,
  requestingStudentId: number,
  _type: string = 'scolarite'
): Promise<ToolResult> {
  try {
    // Security: Only allow students to create their own attestations
    if (studentId !== requestingStudentId) {
      return {
        success: false,
        error: 'Vous ne pouvez créer que vos propres attestations',
      }
    }

    // Create attestation request
    const attestation = await prisma.attestationRequest.create({
      data: {
        studentId,
        status: 'EN_COURS',
        downloadUrl: null,
      },
      select: {
        id: true,
        status: true,
        createdAt: true,
      },
    })

    // Generate PDF in background
    const { generateAndStoreAttestation } = await import('@/lib/pdf-generator')
    const { storeFile } = await import('@/lib/storage')

    generateAndStoreAttestation(attestation.id)
      .then(async ({ pdfBytes, filePath }) => {
        await storeFile(filePath, pdfBytes)
        logger.info(`[AI Tools] Attestation ${attestation.id} generated via tool`)
      })
      .catch(error => {
        logger.error(`[AI Tools] Failed to generate attestation ${attestation.id}`, error)
      })

    return {
      success: true,
      data: {
        id: attestation.id,
        status: attestation.status,
        createdAt: attestation.createdAt.toISOString(),
        message: "Votre demande d'attestation a été créée et est en cours de génération.",
      },
    }
  } catch (error) {
    logger.error('[AI Tools] Error in createAttestationRequest', error)
    return {
      success: false,
      error: "Erreur lors de la création de l'attestation",
    }
  }
}

/**
 * Search FAQ tool
 */
export const searchFAQTool: ToolDefinition = {
  name: 'searchFAQ',
  description: 'Recherche dans la base de connaissances FAQ',
  parameters: {
    type: 'object',
    properties: {
      query: {
        type: 'string',
        description: 'Question ou mots-clés à rechercher',
      },
      category: {
        type: 'string',
        description: 'Catégorie de FAQ (optionnel)',
      },
    },
    required: ['query'],
  },
}

export async function executeSearchFAQ(query: string): Promise<ToolResult> {
  try {
    const { findBestFaqMatch } = await import('./ai-assistant-enhanced')

    // Search in FAQ
    const matchResult = findBestFaqMatch(query, 'student')

    if (!matchResult.entry || matchResult.confidence === 'low') {
      return {
        success: true,
        data: {
          found: false,
          message: 'Aucune réponse pertinente trouvée dans la FAQ',
        },
      }
    }

    return {
      success: true,
      data: {
        found: true,
        question: query, // Use the original query as the question
        answer: matchResult.entry.answer,
        category: matchResult.entry.category,
        confidence: matchResult.confidence,
        score: matchResult.score,
      },
    }
  } catch (error) {
    logger.error('[AI Tools] Error in searchFAQ', error)
    return {
      success: false,
      error: 'Erreur lors de la recherche FAQ',
    }
  }
}

const PORTAL_FEATURE_KEYS = new Set([
  'overview',
  'attestations',
  'absences',
  'notes',
  'documents',
  'inscriptions',
  'calendar',
  'class_messages',
  'orientation',
  'canteen',
  'transport',
  'objets_perdus',
  'support',
  'assistant',
  'settings',
  'login',
])

const PORTAL_FEATURE_ENUM = [
  'overview',
  'attestations',
  'absences',
  'notes',
  'documents',
  'inscriptions',
  'calendar',
  'class_messages',
  'orientation',
  'canteen',
  'transport',
  'objets_perdus',
  'support',
  'assistant',
  'settings',
  'login',
] as const

export const explainPortalFeatureTool: ToolDefinition = {
  name: 'explainPortalFeature',
  description:
    "Explique pas à pas comment utiliser une rubrique du portail élève BotoSchool (menu, URL, étapes). À utiliser quand l'étudiant demande comment faire ou où aller sur le site.",
  parameters: {
    type: 'object',
    properties: {
      feature: {
        type: 'string',
        description: 'Rubrique du portail',
        enum: [...PORTAL_FEATURE_ENUM],
      },
      question: {
        type: 'string',
        description: 'Question originale de l\'élève (pour contexte)',
      },
    },
    required: ['feature'],
  },
}

export const getPortalOverviewTool: ToolDefinition = {
  name: 'getPortalOverview',
  description:
    "Vue d'ensemble du portail BotoSchool : connexion, menu, services principaux. Pour « comment ça marche » ou première visite.",
  parameters: { type: 'object', properties: {} },
}

export const listPortalSectionsTool: ToolDefinition = {
  name: 'listPortalSections',
  description: 'Liste toutes les sections du menu élève avec une courte description.',
  parameters: { type: 'object', properties: {} },
}

export const getStudentAbsencesSummaryTool: ToolDefinition = {
  name: 'getStudentAbsencesSummary',
  description:
    "Résumé des absences de l'étudiant connecté (récentes, justifiées ou non). Utiliser quand il demande ses absences.",
  parameters: {
    type: 'object',
    properties: {
      studentId: { type: 'number', description: "ID de l'étudiant" },
      limit: { type: 'number', description: 'Nombre max (défaut 8)' },
    },
    required: ['studentId'],
  },
}

export const getStudentGradesSummaryTool: ToolDefinition = {
  name: 'getStudentGradesSummary',
  description:
    "Résumé des notes validées de l'étudiant (modules, moyennes). Utiliser quand il demande ses notes ou bulletin.",
  parameters: {
    type: 'object',
    properties: {
      studentId: { type: 'number', description: "ID de l'étudiant" },
    },
    required: ['studentId'],
  },
}

export async function executeExplainPortalFeature(
  feature: string,
  question?: string,
): Promise<ToolResult> {
  try {
    let key = feature as PortalFeatureKey
    if (!PORTAL_FEATURE_KEYS.has(key) && question) {
      const resolved = resolvePortalFeatureKey(question)
      if (resolved) key = resolved
    }
    if (!PORTAL_FEATURE_KEYS.has(key)) {
      return { success: false, error: `Rubrique inconnue: ${feature}` }
    }

    const guide = getPortalGuideForFeature(key)
    return {
      success: true,
      data: {
        feature: key,
        title: guide.title,
        menuLabel: guide.menuLabel,
        path: guide.path,
        formattedGuide: formatGuideForAssistant(guide),
        steps: guide.steps,
      },
    }
  } catch (error) {
    logger.error('[AI Tools] explainPortalFeature', error)
    return { success: false, error: 'Guide portail indisponible' }
  }
}

export async function executeGetPortalOverview(): Promise<ToolResult> {
  try {
    const { getPortalOverviewText } = await import('@/ai/portal-guides')
    return { success: true, data: { overview: getPortalOverviewText() } }
  } catch (error) {
    logger.error('[AI Tools] getPortalOverview', error)
    return { success: false, error: 'Vue d\'ensemble indisponible' }
  }
}

export async function executeListPortalSections(): Promise<ToolResult> {
  try {
    const { PORTAL_FEATURE_GUIDES } = await import('@/ai/portal-guides')
    const sections = Object.values(PORTAL_FEATURE_GUIDES).map((g) => ({
      key: g.key,
      menuLabel: g.menuLabel,
      path: g.path,
      summary: g.summary,
    }))
    return { success: true, data: { sections } }
  } catch (error) {
    logger.error('[AI Tools] listPortalSections', error)
    return { success: false, error: 'Liste des sections indisponible' }
  }
}

export async function executeGetStudentAbsencesSummary(
  studentId: number,
  requestingStudentId: number,
  limit = 8,
): Promise<ToolResult> {
  try {
    if (studentId !== requestingStudentId) {
      return { success: false, error: "Accès refusé aux absences d'un autre élève" }
    }

    const absences = await prisma.classAbsence.findMany({
      where: { studentId },
      orderBy: [{ date: 'desc' }, { createdAt: 'desc' }],
      take: Math.min(limit, 15),
      include: {
        slot: { select: { subject: true, startTime: true, endTime: true } },
      },
    })

    const total = await prisma.classAbsence.count({ where: { studentId } })
    const unjustified = await prisma.classAbsence.count({
      where: { studentId, NOT: { justified: true } },
    })

    return {
      success: true,
      data: {
        total,
        unjustifiedCount: unjustified,
        recent: absences.map((a) => ({
          date: a.date,
          subject: a.slot?.subject ?? '—',
          time: a.slot ? `${a.slot.startTime}-${a.slot.endTime}` : '',
          justified: a.justified,
          menuHint: 'Menu « Absences » ou /dashboard?section=absences',
        })),
      },
    }
  } catch (error) {
    logger.error('[AI Tools] getStudentAbsencesSummary', error)
    return { success: false, error: 'Impossible de charger les absences' }
  }
}

export async function executeGetStudentGradesSummary(
  studentId: number,
  requestingStudentId: number,
): Promise<ToolResult> {
  try {
    if (studentId !== requestingStudentId) {
      return { success: false, error: "Accès refusé aux notes d'un autre élève" }
    }

    const grades = await prisma.studentGrade.findMany({
      where: { studentId, validatedAt: { not: null } },
      select: { moduleName: true, value: true },
      orderBy: { moduleName: 'asc' },
    })

    if (grades.length === 0) {
      return {
        success: true,
        data: {
          hasGrades: false,
          message:
            'Aucune note validée pour le moment. Consultez « Mes notes » sur le portail lorsque l\'administration les publie.',
          menuHint: '/dashboard?section=notes',
        },
      }
    }

    const byModule: Record<string, number[]> = {}
    for (const g of grades) {
      if (!byModule[g.moduleName]) byModule[g.moduleName] = []
      byModule[g.moduleName].push(g.value)
    }

    const modules = Object.entries(byModule).map(([name, vals]) => ({
      moduleName: name,
      average: Math.round((vals.reduce((s, v) => s + v, 0) / vals.length) * 100) / 100,
      count: vals.length,
    }))

    return {
      success: true,
      data: {
        hasGrades: true,
        moduleCount: modules.length,
        modules: modules.slice(0, 12),
        menuHint: '/dashboard?section=notes',
      },
    }
  } catch (error) {
    logger.error('[AI Tools] getStudentGradesSummary', error)
    return { success: false, error: 'Impossible de charger les notes' }
  }
}

export const getStudentDownloadLinksTool: ToolDefinition = {
  name: 'getStudentDownloadLinks',
  description:
    "Retourne les liens de téléchargement de l'élève (bulletin PDF, attestations, emploi du temps). À utiliser quand l'utilisateur demande un téléchargement ou un lien.",
  parameters: {
    type: 'object',
    properties: {
      studentId: { type: 'number', description: "ID de l'étudiant" },
      documentType: {
        type: 'string',
        description: 'bulletin|attestation|emploi|all',
        enum: ['bulletin', 'attestation', 'emploi', 'all'],
      },
    },
    required: ['studentId'],
  },
}

export async function executeGetStudentDownloadLinks(
  studentId: number,
  requestingStudentId: number,
  documentType?: string,
): Promise<ToolResult> {
  if (studentId !== requestingStudentId) {
    return { success: false, error: "Vous ne pouvez accéder qu'à vos propres documents" }
  }
  try {
    const { buildStudentDownloadLinks } = await import('@/lib/student-download-links')
    const { resolveAppBaseUrl } = await import('@/lib/app-base-url')
    const kind = (documentType as 'bulletin' | 'attestation' | 'emploi' | 'all') || 'all'
    const { links, message } = await buildStudentDownloadLinks(
      studentId,
      kind,
      resolveAppBaseUrl(),
    )
    return { success: true, data: { links, message } }
  } catch (error) {
    logger.error('[AI Tools] getStudentDownloadLinks', error)
    return { success: false, error: 'Impossible de récupérer les liens' }
  }
}

/**
 * All available tools
 */
export const availableTools: ToolDefinition[] = [
  getStudentProfileTool,
  getAttestationStatusTool,
  createAttestationRequestTool,
  searchFAQTool,
  explainPortalFeatureTool,
  getPortalOverviewTool,
  listPortalSectionsTool,
  getStudentAbsencesSummaryTool,
  getStudentGradesSummaryTool,
  getStudentDownloadLinksTool,
]

/**
 * Execute a tool call
 */
export async function executeTool(
  toolCall: ToolCall,
  requestingStudentId: number
): Promise<ToolResult> {
  const { name, arguments: args } = toolCall

  try {
    switch (name) {
      case 'getStudentProfile':
        return await executeGetStudentProfile(args.studentId, requestingStudentId)

      case 'getAttestationStatus':
        return await executeGetAttestationStatus(args.studentId, requestingStudentId, args.status)

      case 'createAttestationRequest':
        return await executeCreateAttestationRequest(args.studentId, requestingStudentId, args.type)

      case 'searchFAQ':
        return await executeSearchFAQ(args.query)

      case 'explainPortalFeature':
        return await executeExplainPortalFeature(args.feature, args.question)

      case 'getPortalOverview':
        return await executeGetPortalOverview()

      case 'listPortalSections':
        return await executeListPortalSections()

      case 'getStudentAbsencesSummary':
        return await executeGetStudentAbsencesSummary(
          args.studentId,
          requestingStudentId,
          args.limit,
        )

      case 'getStudentGradesSummary':
        return await executeGetStudentGradesSummary(args.studentId, requestingStudentId)

      case 'getStudentDownloadLinks':
        return await executeGetStudentDownloadLinks(
          args.studentId,
          requestingStudentId,
          args.documentType,
        )

      default:
        return {
          success: false,
          error: `Tool inconnu: ${name}`,
        }
    }
  } catch (error) {
    logger.error(`[AI Tools] Error executing tool ${name}`, error)
    return {
      success: false,
      error: `Erreur lors de l'exécution de ${name}`,
    }
  }
}

/**
 * Convert tools to OpenAI function format
 */
export function toolsToOpenAIFunctions(): Array<{
  type: 'function'
  function: ToolDefinition
}> {
  return availableTools.map(tool => ({
    type: 'function' as const,
    function: tool,
  }))
}
