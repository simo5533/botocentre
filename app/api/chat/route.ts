// POST /api/chat - Envoie un message et reçoit une réponse de l'assistant IA
// Expert-level chat API avec détection du type d'utilisateur et réponses adaptées

import { type NextRequest } from 'next/server'
import { prisma } from '@/database/db'
import { openai, OPENAI_CONFIG } from '@/ai/openai'
import {
  getLocalAssistantAnswer,
  detectUserType,
  buildStudentContext,
  systemPrompt,
  analyzeQuestionIntent,
  findBestFaqMatch,
} from '@/ai/assistant/ai-assistant-enhanced'
import { chatRequestSchema } from '@/lib/validations'
import { requireAuth } from '@/lib/auth'
import { rateLimitMiddleware, createRateLimitHeaders } from '@/lib/rate-limit-unified'
import { RateLimitError, ValidationError } from '@/lib/errors'
import { successResponse, errorResponse } from '@/lib/api-response'
import { sanitizeInput } from '@/lib/sanitize'
import { logDataAccess } from '@/lib/audit'
import { getRequestMetadata } from '@/lib/api/request-helpers'
import { recordChatRequest } from '@/lib/metrics/prometheus'
import { getCached, setCached } from '@/lib/redis'
import { logger } from '@/lib/logger'
import { answerStudentDownloadQuestion } from '@/lib/student-download-links'
import { originFromRequest } from '@/lib/app-base-url'

// Type helper for Prisma enum compatibility (SQLite uses String)
type MessageSender = 'USER' | 'ASSISTANT'

export async function POST(req: NextRequest) {
  try {
    // Get authenticated student ID
    const payload = await requireAuth()
    const studentId = payload.studentId

    // Type guard: ensure studentId is present (required for student routes)
    if (!studentId) {
      return errorResponse('Authentification requise', 401, 'AUTHENTICATION_REQUIRED')
    }

    const body = await req.json()

    // Validate input with Zod
    const validationResult = chatRequestSchema.safeParse({
      ...body,
      studentId,
    })
    if (!validationResult.success) {
      const fields: Record<string, string[]> = {}
      validationResult.error.errors.forEach(
        (err: { path: (string | number)[]; message: string }) => {
          const path = err.path.join('.')
          if (!fields[path]) fields[path] = []
          fields[path].push(err.message)
        }
      )
      return errorResponse('Validation échouée', 400, 'VALIDATION_ERROR', fields)
    }

    const { question: rawQuestion, userType } = validationResult.data

    // Sanitize user input to prevent XSS
    const question = sanitizeInput(rawQuestion)

    // Unified rate limiting with Redis fallback + bot detection
    const rateLimitResult = await rateLimitMiddleware(req, studentId)
    if (!rateLimitResult.allowed) {
      const headers = createRateLimitHeaders(rateLimitResult)
      return errorResponse(
        'Trop de requêtes. Veuillez réessayer plus tard.',
        429,
        'RATE_LIMIT_EXCEEDED',
        undefined,
        headers
      )
    }

    // Log only in development for performance
    if (process.env.NODE_ENV === 'development') {
      console.log('[chat] Received request', {
        studentId,
        questionLength: question.length,
        userType,
      })
    }

    // OPTIMIZATION: Récupération du contexte étudiant avec cache pour éviter requêtes DB répétées
    let student: {
      id: number
      firstName: string
      lastName: string
      filiere: string
      annee: string
    } | null = null
    try {
      // Check cache first (student data is cached in /api/auth/me)
      const cacheKey = `student:${studentId}`
      const cached = await getCached<{
        student: { id: number; firstName: string; lastName: string; filiere: string; annee: string }
      }>(cacheKey)

      if (cached?.student) {
        student = cached.student
      } else {
        // Fallback to DB if not in cache
        student = await prisma.student.findUnique({
          where: { id: studentId },
          select: {
            id: true,
            firstName: true,
            lastName: true,
            filiere: true,
            annee: true,
            // Exclude password and email for security
          },
        })
        // Cache for 10 minutes if found
        if (student) {
          await setCached(cacheKey, { student }, 600)
        }
      }
    } catch (dbError) {
      logger.error('[chat] ERROR fetching student context', dbError)
      // Continue sans contexte étudiant (fallback will work)
    }

    // OPTIMIZATION: Paralléliser les opérations indépendantes pour améliorer les performances
    // Ces opérations peuvent s'exécuter en parallèle car elles ne dépendent pas les unes des autres
    const userTypeSafe: 'student' | 'teacher' | 'staff' | 'admin' = userType || 'student'
    const [detectedType, analyzedIntent, faqMatchResult, ragResult] = await Promise.allSettled([
      Promise.resolve(detectUserType(question, userTypeSafe)),
      Promise.resolve(analyzeQuestionIntent(question)),
      Promise.resolve(findBestFaqMatch(question, userTypeSafe)),
      // RAG retrieval avec timeout de 5s pour éviter les blocages
      Promise.race([
        (async () => {
          try {
            const { retrieveChunks, formatChunksForContext, generateCitations } =
              await import('@/ai/rag/retrieval')
            const retrievedChunks = await retrieveChunks(question, {
              limit: 3,
              minScore: 0.6,
              useHybridSearch: true,
            })

            if (retrievedChunks.length > 0) {
              return {
                context: formatChunksForContext(retrievedChunks),
                citations: generateCitations(retrievedChunks),
              }
            }
            return { context: '', citations: [] }
          } catch (error) {
            logger.warn('[chat] RAG retrieval failed', {
              error: error instanceof Error ? error.message : String(error),
            })
            return { context: '', citations: [] }
          }
        })(),
        new Promise<{ context: string; citations: any[] }>(resolve => {
          setTimeout(() => resolve({ context: '', citations: [] }), 5000) // 5s timeout
        }),
      ]),
    ])

    // Extraire les résultats (avec fallback en cas d'erreur)
    const finalDetectedType: 'student' | 'teacher' | 'staff' =
      detectedType.status === 'fulfilled'
        ? (detectedType.value as 'student' | 'teacher' | 'staff')
        : userType || 'student'
    const finalAnalyzedIntent =
      analyzedIntent.status === 'fulfilled'
        ? analyzedIntent.value
        : { intent: 'general', confidence: 0.5, isUrgent: false, language: 'fr', keywords: [] }
    const finalFaqMatch =
      faqMatchResult.status === 'fulfilled'
        ? faqMatchResult.value
        : { entry: null, score: 0, confidence: 'low' as const }
    const finalRagResult =
      ragResult.status === 'fulfilled' ? ragResult.value : { context: '', citations: [] }

    const ragContext = finalRagResult.context
    const ragCitations = finalRagResult.citations

    // Liens de téléchargement (bulletin, attestation, emploi du temps) — réponse directe
    const downloadAnswer = await answerStudentDownloadQuestion(
      studentId,
      question,
      originFromRequest(req),
    )
    if (downloadAnswer) {
      void prisma.chatMessage
        .createMany({
          data: [
            { studentId, sender: 'USER' as MessageSender, text: question },
            { studentId, sender: 'ASSISTANT' as MessageSender, text: downloadAnswer },
          ],
        })
        .catch((err: unknown) => logger.error('[chat] Error saving download messages', err))
      recordChatRequest('fallback')
      return successResponse({ answer: downloadAnswer })
    }

    // Construction du contexte étudiant pour OpenAI
    const context = buildStudentContext(student)

    // Construction du message utilisateur complet pour OpenAI avec contexte enrichi
    const fullUserMessage = [
      context,
      ragContext
        ? `=== DOCUMENTATION PORTAIL (PRIORITAIRE) ===\n${ragContext}\n(En cas d’écart, ces extraits décrivent le site actuel.)\n`
        : "=== AUCUN EXTRAIT RAG : reste générique sur les libellés exacts; renvoie vers les sections du menu. ===\n",
      `Type d'utilisateur détecté: ${finalDetectedType}.`,
      `Intention détectée: ${finalAnalyzedIntent.intent} (confiance: ${(finalAnalyzedIntent.confidence * 100).toFixed(0)}%)`,
      finalAnalyzedIntent.isUrgent ? '⚠️ URGENCE DÉTECTÉE - Priorité haute' : '',
      finalAnalyzedIntent.language !== 'fr'
        ? `Langue détectée: ${finalAnalyzedIntent.language}`
        : '',
      finalFaqMatch.entry && finalFaqMatch.confidence !== 'low'
        ? `Contexte FAQ: ${finalFaqMatch.entry.category} (score: ${finalFaqMatch.score.toFixed(2)})`
        : '',
      "=== QUESTION DE L'UTILISATEUR ===",
      question.trim(),
      ragCitations.length > 0
        ? `\n💡 Sources disponibles: ${ragCitations.map(c => c.title).join(', ')}. Mentionne ces sources si tu les utilises.`
        : '',
      "Réponds UNIQUEMENT à cette question spécifique. Ne répète pas les informations d'introduction sur tes capacités.",
    ]
      .filter(Boolean) // Enlève les chaînes vides
      .join('\n')

    /**
     * Handle local fallback mode (no OpenAI API key)
     * Uses intelligent FAQ-based knowledge base
     */
    const handleLocalFallback = async (): Promise<string> => {
      if (process.env.NODE_ENV === 'development') {
        logger.debug('[chat] Using LOCAL FALLBACK path (no OPENAI_API_KEY)', {
          question: question.substring(0, 50),
        })
      }

      // Use getLocalAssistantAnswer which has comprehensive knowledge base (100+ entries)
      // IMPORTANT: Pass the original question (not normalized) so it can be used in context
      const answer = getLocalAssistantAnswer(question, finalDetectedType)

      // Personalize with student context if available (only for greetings)
      if (student?.firstName && (answer.includes('Bonjour') || answer.includes('bonjour'))) {
        return answer.replace(/Bonjour/g, `Bonjour ${student.firstName}`)
      }

      return answer
    }

    /**
     * Handle OpenAI mode with automatic fallback on error
     */
    const handleOpenAIMode = async (): Promise<{ answer: string; usedFallback: boolean }> => {
      if (process.env.NODE_ENV === 'development') {
        logger.debug('[chat] Using OPENAI path')
      }

      if (!openai) {
        // Should not happen, but safety check
        return { answer: await handleLocalFallback(), usedFallback: true }
      }

      try {
        // Get conversation context with memory compression
        const { getConversationContext, compressConversationForContext } =
          await import('@/ai/assistant/conversation-memory')
        const conversationContext = await getConversationContext(studentId, 10)

        // Compress conversation for OpenAI context (max 2000 tokens)
        const compressedHistory = compressConversationForContext(conversationContext, 2000)

        // Build conversation history for OpenAI
        // Use compressed history if available, otherwise use recent messages directly
        const conversationHistory: Array<{
          role: 'system' | 'user' | 'assistant'
          content: string
        }> = []

        if (compressedHistory && conversationContext.summary) {
          // Add compressed history as context
          conversationHistory.push({
            role: 'system',
            content: compressedHistory,
          })
        } else {
          // Fallback: use recent messages directly
          conversationContext.recentMessages.forEach(msg => {
            const role = msg.sender === 'USER' ? 'user' : 'assistant'
            conversationHistory.push({
              role: role as 'user' | 'assistant',
              content: msg.text,
            })
          })
        }

        // Construire le message système enrichi avec contexte
        const enrichedSystemPrompt = `${systemPrompt}

📋 CONTEXTE DE LA REQUÊTE ACTUELLE :
- Intention détectée : ${finalAnalyzedIntent.intent}
- Confiance : ${(finalAnalyzedIntent.confidence * 100).toFixed(0)}%
- Urgence : ${finalAnalyzedIntent.isUrgent ? 'OUI ⚠️' : 'Non'}
- Langue : ${finalAnalyzedIntent.language}
${
  finalFaqMatch.entry && finalFaqMatch.confidence !== 'low'
    ? `- Match FAQ trouvé : ${finalFaqMatch.entry.category} (score: ${finalFaqMatch.score.toFixed(2)})`
    : '- Aucun match FAQ précis'
}
- Mots-clés détectés : ${finalAnalyzedIntent.keywords.join(', ') || 'aucun'}

💡 UTILISE CES INFORMATIONS pour guider ta réponse, mais ne les mentionne pas explicitement à l'utilisateur.`

        // Build OpenAI request params with optional parameters
        // Access config properties safely (TypeScript may not infer all properties from 'as const')
        const config = OPENAI_CONFIG as typeof OPENAI_CONFIG & {
          top_p?: number
          frequency_penalty?: number
          presence_penalty?: number
        }

        // Import tools for function calling
        const { toolsToOpenAIFunctions, executeTool } = await import('@/ai/assistant/ai-tools')
        const tools = toolsToOpenAIFunctions()

        const completionParams: {
          model: string
          messages: Array<{ role: 'system' | 'user' | 'assistant'; content: string }>
          temperature: number
          max_tokens: number
          top_p?: number
          frequency_penalty?: number
          presence_penalty?: number
          tools?: Array<{ type: 'function'; function: any }>
          tool_choice?: 'auto' | 'none' | { type: 'function'; function: { name: string } }
        } = {
          model: config.model,
          messages: [
            { role: 'system' as const, content: enrichedSystemPrompt },
            ...conversationHistory,
            { role: 'user' as const, content: fullUserMessage },
          ],
          temperature: config.temperature,
          max_tokens: config.max_tokens,
          tools: tools.length > 0 ? tools : undefined,
          tool_choice: 'auto', // Let AI decide when to use tools
        }

        // Add optional parameters if they exist
        if (typeof config.top_p === 'number') {
          completionParams.top_p = config.top_p
        }
        if (typeof config.frequency_penalty === 'number') {
          completionParams.frequency_penalty = config.frequency_penalty
        }
        if (typeof config.presence_penalty === 'number') {
          completionParams.presence_penalty = config.presence_penalty
        }

        let completion = await openai.chat.completions.create(completionParams)

        // Handle function calling if AI requests tool usage
        const message = completion.choices[0]?.message
        const toolCalls = message?.tool_calls

        if (toolCalls && toolCalls.length > 0) {
          // Execute tools and get results
          const toolResults = await Promise.all(
            toolCalls.map(
              async (toolCall: { id: string; function: { name: string; arguments: string } }) => {
                try {
                  const result = await executeTool(
                    {
                      name: toolCall.function.name,
                      arguments: JSON.parse(toolCall.function.arguments || '{}'),
                    },
                    studentId
                  )

                  return {
                    role: 'tool' as const,
                    tool_call_id: toolCall.id,
                    content: JSON.stringify(result),
                  }
                } catch (error) {
                  logger.error(`[chat] Error executing tool ${toolCall.function.name}`, error)
                  return {
                    role: 'tool' as const,
                    tool_call_id: toolCall.id,
                    content: JSON.stringify({
                      success: false,
                      error: "Erreur lors de l'exécution de l'outil",
                    }),
                  }
                }
              }
            )
          )

          // Make a second call with tool results
          completion = await openai.chat.completions.create({
            ...completionParams,
            messages: [
              { role: 'system' as const, content: enrichedSystemPrompt },
              ...conversationHistory,
              { role: 'user' as const, content: fullUserMessage },
              message!, // Include the message with tool calls
              ...toolResults, // Include tool results
            ],
          })
        }

        // Type guard: ensure we have a ChatCompletion (not a Stream)
        if ('choices' in completion && Array.isArray(completion.choices)) {
          const answer = completion.choices[0]?.message?.content?.trim() ?? ''

          if (!answer || answer.trim().length === 0) {
            if (process.env.NODE_ENV === 'development') {
              logger.warn('[chat] Empty answer from OpenAI, using local fallback')
            }
            return { answer: await handleLocalFallback(), usedFallback: true }
          }

          return { answer, usedFallback: false }
        }

        // Fallback if we get a Stream (shouldn't happen with our config, but safety check)
        if (process.env.NODE_ENV === 'development') {
          logger.warn('[chat] Unexpected stream response from OpenAI, using local fallback')
        }
        return { answer: await handleLocalFallback(), usedFallback: true }
      } catch (err) {
        // Always log errors (important for debugging)
        logger.error('[chat] OpenAI error, using local fallback', err)

        // Log detailed error only in development
        if (process.env.NODE_ENV === 'development' && err instanceof Error) {
          logger.debug('[chat] OpenAI error details', {
            name: err.name,
            message: err.message,
            stack: err.stack?.substring(0, 200),
          })
        }

        // Fallback silencieux - retourner directement la réponse du fallback sans message explicatif
        // L'utilisateur n'a pas besoin de savoir qu'on utilise le fallback, il veut juste une réponse
        const fallbackAnswer = await handleLocalFallback()

        return { answer: fallbackAnswer, usedFallback: true }
      }
    }

    /**
     * Save messages to database (non-blocking)
     */
    const saveMessages = async (answer: string) => {
      if (!studentId) return

      try {
        await prisma.chatMessage.createMany({
          data: [
            {
              studentId,
              sender: 'USER' as MessageSender,
              text: question,
            },
            {
              studentId,
              sender: 'ASSISTANT' as MessageSender,
              text: answer,
            },
          ],
        })
      } catch (dbError) {
        logger.error('[chat] Error saving messages to DB (non-critical)', dbError)
        // Continue - message saving is not critical for functionality
      }
    }

    // Main logic: choose between OpenAI and local fallback
    let answer: string
    let usedFallback = false
    let mode: 'fallback' | 'openai' | 'openai-fallback' = 'fallback'

    if (!openai) {
      // No OpenAI key - use local fallback
      answer = await handleLocalFallback()
      mode = 'fallback'
    } else {
      // Try OpenAI with automatic fallback
      const result = await handleOpenAIMode()
      answer = result.answer
      usedFallback = result.usedFallback
      mode = usedFallback ? 'openai-fallback' : 'openai'
    }

    // Record metrics (map openai-fallback to fallback for metrics)
    recordChatRequest(
      mode === 'openai-fallback' ? 'fallback' : mode === 'openai' ? 'openai' : 'fallback'
    )

    // Get request metadata for audit
    const metadata = getRequestMetadata(req)

    // OPTIMIZATION: Paralléliser saveMessages et logDataAccess (non-bloquants, indépendants)
    // Ces opérations ne doivent pas bloquer la réponse à l'utilisateur
    Promise.all([
      saveMessages(answer),
      logDataAccess(
        'STUDENT',
        studentId,
        'CHAT',
        'CREATE',
        undefined, // entityId
        { messageCount: 2, mode },
        metadata.ipAddress || undefined,
        metadata.userAgent || undefined,
        metadata.requestId
      ),
    ]).catch((err: unknown) => {
      // Log errors but don't block response
      logger.error('[chat] Error in background operations', err)
    })

    // Log only in development for performance
    if (process.env.NODE_ENV === 'development') {
      logger.debug('[chat] Returning answer', { answerLength: answer.length, mode })
    }

    return successResponse({
      answer,
      ...(ragCitations.length > 0 && {
        metadata: {
          ragCitations,
        },
      }),
    })
  } catch (error) {
    if (error instanceof RateLimitError || error instanceof ValidationError) {
      return errorResponse(error.message, error.statusCode, error.code)
    }
    logger.error('[chat] ERROR in POST /api/chat', error)
    return errorResponse(
      'Une erreur est survenue côté assistant IA. Merci de réessayer plus tard.',
      500
    )
  }
}
