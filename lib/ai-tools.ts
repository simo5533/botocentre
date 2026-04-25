/**
 * AI Tools - Function Calling
 * 
 * Tools that the AI assistant can call to perform actions
 * Implements OpenAI function calling pattern
 */

import { prisma } from './db'
import { logger } from './logger'
// import { NotFoundError } from './errors' // Unused for now

export interface ToolDefinition {
  name: string
  description: string
  parameters: {
    type: 'object'
    properties: Record<string, {
      type: string
      description: string
      enum?: string[]
    }>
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
  description: 'Récupère le profil complet d\'un étudiant (nom, filière, année, etc.)',
  parameters: {
    type: 'object',
    properties: {
      studentId: {
        type: 'number',
        description: 'ID de l\'étudiant',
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
        error: 'Vous ne pouvez accéder qu\'à votre propre profil',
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
  description: 'Récupère le statut des attestations d\'un étudiant',
  parameters: {
    type: 'object',
    properties: {
      studentId: {
        type: 'number',
        description: 'ID de l\'étudiant',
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
        error: 'Vous ne pouvez accéder qu\'à vos propres attestations',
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
      enCours: attestations.filter((a) => a.status === 'EN_COURS').length,
      terminees: attestations.filter((a) => a.status === 'TERMINEE').length,
      annulees: attestations.filter((a) => a.status === 'ANNULEE').length,
    }

    return {
      success: true,
      data: {
        attestations: attestations.map((a) => ({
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
  description: 'Crée une demande d\'attestation pour un étudiant',
  parameters: {
    type: 'object',
    properties: {
      studentId: {
        type: 'number',
        description: 'ID de l\'étudiant',
      },
      type: {
        type: 'string',
        description: 'Type d\'attestation',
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
    const { generateAndStoreAttestation } = await import('./pdf-generator')
    const { storeFile } = await import('./storage')

    generateAndStoreAttestation(attestation.id)
      .then(async ({ pdfBytes, filePath }) => {
        await storeFile(filePath, pdfBytes)
        logger.info(`[AI Tools] Attestation ${attestation.id} generated via tool`)
      })
      .catch((error) => {
        logger.error(`[AI Tools] Failed to generate attestation ${attestation.id}`, error)
      })

    return {
      success: true,
      data: {
        id: attestation.id,
        status: attestation.status,
        createdAt: attestation.createdAt.toISOString(),
        message: 'Votre demande d\'attestation a été créée et est en cours de génération.',
      },
    }
  } catch (error) {
    logger.error('[AI Tools] Error in createAttestationRequest', error)
    return {
      success: false,
      error: 'Erreur lors de la création de l\'attestation',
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

export async function executeSearchFAQ(
  query: string
): Promise<ToolResult> {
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

/**
 * All available tools
 */
export const availableTools: ToolDefinition[] = [
  getStudentProfileTool,
  getAttestationStatusTool,
  createAttestationRequestTool,
  searchFAQTool,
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
        return await executeGetAttestationStatus(
          args.studentId,
          requestingStudentId,
          args.status
        )

      case 'createAttestationRequest':
        return await executeCreateAttestationRequest(
          args.studentId,
          requestingStudentId,
          args.type
        )

      case 'searchFAQ':
        return await executeSearchFAQ(args.query)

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
  return availableTools.map((tool) => ({
    type: 'function' as const,
    function: tool,
  }))
}

