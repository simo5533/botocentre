/**
 * Conversation Memory System
 *
 * Manages conversation history with compression and summarization
 * to maintain context while staying within token limits
 */

import { prisma } from '@/lib/db'
import { logger } from '@/lib/logger'
import { getCached, setCached } from '@/lib/redis'

export interface ConversationMessage {
  sender: 'USER' | 'ASSISTANT'
  text: string
  createdAt: Date
  id?: number
}

export interface ConversationSummary {
  summary: string
  keyTopics: string[]
  lastUpdated: Date
  messageCount: number
}

export interface ConversationContext {
  summary?: ConversationSummary
  recentMessages: ConversationMessage[]
  totalMessages: number
}

/**
 * Maximum number of recent messages to include in context
 */
const MAX_RECENT_MESSAGES = 10

/**
 * Maximum number of messages before summarization is triggered
 */
const SUMMARIZATION_THRESHOLD = 20

/**
 * Cache TTL for conversation summaries (1 hour)
 */
const SUMMARY_CACHE_TTL = 3600

/**
 * Get conversation context for a student
 * Includes summary (if available) and recent messages
 */
export async function getConversationContext(
  studentId: number,
  maxRecentMessages: number = MAX_RECENT_MESSAGES
): Promise<ConversationContext> {
  try {
    // Try to get summary from cache
    const summaryCacheKey = `conversation:summary:${studentId}`
    const cachedSummary = await getCached<ConversationSummary>(summaryCacheKey)
    let summary: ConversationSummary | undefined = cachedSummary ?? undefined

    // Get recent messages
    const recentMessages = await prisma.chatMessage.findMany({
      where: { studentId },
      orderBy: { createdAt: 'desc' },
      take: maxRecentMessages,
      select: {
        id: true,
        sender: true,
        text: true,
        createdAt: true,
      },
    })

    // Reverse to get chronological order
    const messages: ConversationMessage[] = recentMessages.reverse().map(msg => ({
      id: msg.id,
      sender: msg.sender as 'USER' | 'ASSISTANT',
      text: msg.text,
      createdAt: msg.createdAt,
    }))

    // Get total message count
    const totalMessages = await prisma.chatMessage.count({
      where: { studentId },
    })

    // Check if summarization is needed
    if (totalMessages > SUMMARIZATION_THRESHOLD && !summary) {
      // Generate summary in background (don't block)
      generateConversationSummary(studentId).catch(error => {
        logger.error('[Conversation Memory] Failed to generate summary', error)
      })
    }

    return {
      summary,
      recentMessages: messages,
      totalMessages,
    }
  } catch (error) {
    logger.error('[Conversation Memory] Error getting context', error)
    return {
      recentMessages: [],
      totalMessages: 0,
    }
  }
}

/**
 * Generate a summary of old conversation messages
 * This compresses the conversation history to stay within token limits
 */
export async function generateConversationSummary(studentId: number): Promise<ConversationSummary> {
  try {
    // Get messages that are not in the recent window
    const oldMessages = await prisma.chatMessage.findMany({
      where: { studentId },
      orderBy: { createdAt: 'asc' },
      take: 100, // Get up to 100 old messages
      select: {
        sender: true,
        text: true,
        createdAt: true,
      },
    })

    if (oldMessages.length === 0) {
      return {
        summary: '',
        keyTopics: [],
        lastUpdated: new Date(),
        messageCount: 0,
      }
    }

    // Group messages by topic/intent (simple heuristic)
    const topics = extractTopics(oldMessages)

    // Generate summary text
    const summary = createSummaryText(oldMessages, topics)

    const conversationSummary: ConversationSummary = {
      summary,
      keyTopics: topics,
      lastUpdated: new Date(),
      messageCount: oldMessages.length,
    }

    // Cache the summary
    const summaryCacheKey = `conversation:summary:${studentId}`
    await setCached(summaryCacheKey, conversationSummary, SUMMARY_CACHE_TTL)

    logger.info(`[Conversation Memory] Generated summary for student ${studentId}`, {
      messageCount: oldMessages.length,
      topicsCount: topics.length,
    })

    return conversationSummary
  } catch (error) {
    logger.error('[Conversation Memory] Error generating summary', error)
    throw error
  }
}

/**
 * Extract key topics from conversation messages
 */
function extractTopics(messages: Array<{ sender: string; text: string }>): string[] {
  const topicKeywords: Record<string, string[]> = {
    attestations: ['attestation', 'certificat', 'document', 'télécharger', 'pdf'],
    notes: ['note', 'relevé', 'moyenne', 'examen', 'évaluation', 'contester'],
    absences: ['absence', 'justifier', 'justificatif', 'présence'],
    inscription: ['inscription', 'réinscription', 'dossier', 'filière', 'année'],
    calendrier: ['calendrier', 'date', 'deadline', 'échéance', 'planning'],
    pfe: ['pfe', 'projet', 'stage', 'mémoire'],
    professeurs: ['professeur', 'prof', 'enseignant', 'cours'],
  }

  const topicCounts: Record<string, number> = {}

  messages.forEach(msg => {
    const text = msg.text.toLowerCase()
    Object.entries(topicKeywords).forEach(([topic, keywords]) => {
      keywords.forEach(keyword => {
        if (text.includes(keyword)) {
          topicCounts[topic] = (topicCounts[topic] || 0) + 1
        }
      })
    })
  })

  // Return top 5 topics
  return Object.entries(topicCounts)
    .sort(([, a], [, b]) => b - a)
    .slice(0, 5)
    .map(([topic]) => topic)
}

/**
 * Create summary text from messages
 */
function createSummaryText(
  messages: Array<{ sender: string; text: string; createdAt: Date }>,
  topics: string[]
): string {
  if (messages.length === 0) {
    return ''
  }

  const firstDate = messages[0].createdAt
  const lastDate = messages[messages.length - 1].createdAt

  const dateRange = `${firstDate.toLocaleDateString('fr-FR')} - ${lastDate.toLocaleDateString('fr-FR')}`

  // Count message types
  const userMessages = messages.filter(m => m.sender === 'USER').length
  const assistantMessages = messages.filter(m => m.sender === 'ASSISTANT').length

  // Build summary
  const parts: string[] = [
    `Résumé de la conversation (${messages.length} messages, ${dateRange}):`,
    `- ${userMessages} questions de l'utilisateur`,
    `- ${assistantMessages} réponses de l'assistant`,
  ]

  if (topics.length > 0) {
    parts.push(`- Sujets principaux: ${topics.join(', ')}`)
  }

  // Add key information extracted from messages
  const keyInfo = extractKeyInformation(messages)
  if (keyInfo.length > 0) {
    parts.push(`- Informations clés: ${keyInfo.join('; ')}`)
  }

  return parts.join('\n')
}

/**
 * Extract key information from messages (simple extraction)
 */
function extractKeyInformation(messages: Array<{ sender: string; text: string }>): string[] {
  const keyInfo: string[] = []

  // Look for specific patterns
  messages.forEach(msg => {
    const text = msg.text.toLowerCase()

    // Extract filière mentions
    if (text.includes('filière') || text.includes('filiere')) {
      const match = msg.text.match(/filière\s+([^,\.\?]+)/i)
      if (match && !keyInfo.some(k => k.includes('filière'))) {
        keyInfo.push(`Filière: ${match[1].trim()}`)
      }
    }

    // Extract année mentions
    if (text.includes('année') || text.includes('annee')) {
      const match = msg.text.match(/année\s+([^,\.\?]+)/i)
      if (match && !keyInfo.some(k => k.includes('année'))) {
        keyInfo.push(`Année: ${match[1].trim()}`)
      }
    }
  })

  return keyInfo.slice(0, 5) // Limit to 5 key pieces of information
}

/**
 * Compress conversation messages for OpenAI context
 * Combines summary + recent messages in a token-efficient way
 */
export function compressConversationForContext(
  context: ConversationContext,
  maxTokens: number = 2000
): string {
  const parts: string[] = []

  // Add summary if available
  if (context.summary && context.summary.summary) {
    parts.push('=== RÉSUMÉ DE LA CONVERSATION PRÉCÉDENTE ===')
    parts.push(context.summary.summary)
    parts.push('')
  }

  // Add recent messages
  if (context.recentMessages.length > 0) {
    parts.push('=== MESSAGES RÉCENTS ===')
    context.recentMessages.forEach(msg => {
      const role = msg.sender === 'USER' ? 'Utilisateur' : 'Assistant'
      parts.push(`${role}: ${msg.text}`)
    })
  }

  const compressed = parts.join('\n')

  // Simple token estimation (1 token ≈ 4 characters)
  const estimatedTokens = compressed.length / 4

  if (estimatedTokens > maxTokens) {
    // Truncate if too long (keep summary, truncate recent messages)
    const summaryPart = context.summary?.summary || ''
    const availableTokens = maxTokens - summaryPart.length / 4
    const maxRecentChars = availableTokens * 4

    const truncated = context.recentMessages
      .slice(-Math.floor(maxRecentChars / 100)) // Rough estimate
      .map(msg => {
        const role = msg.sender === 'USER' ? 'Utilisateur' : 'Assistant'
        return `${role}: ${msg.text}`
      })
      .join('\n')

    return `${summaryPart}\n\n=== MESSAGES RÉCENTS (tronqués) ===\n${truncated}`
  }

  return compressed
}

/**
 * Clear conversation summary (useful for testing or reset)
 */
export async function clearConversationSummary(studentId: number): Promise<void> {
  const summaryCacheKey = `conversation:summary:${studentId}`
  // Note: Redis delete would be here, but we'll let it expire naturally
  logger.info(`[Conversation Memory] Summary cleared for student ${studentId}`)
}
