// GET /api/chat/history - Récupère l'historique de conversation pour un étudiant avec pagination
import { type NextRequest } from "next/server"
import { prisma } from "@/database/db"
import { requireAuth } from "@/lib/auth"
import { NotFoundError, ValidationError } from "@/lib/errors"
import { successResponse, errorResponse } from "@/lib/api-response"
import { getCached, setCached } from "@/lib/redis"
import { logger } from "@/lib/logger"

export type ChatHistoryMessage = {
  id: number
  sender: "user" | "assistant"
  text: string
  createdAt: string
}

export type PaginatedChatHistory = {
  messages: ChatHistoryMessage[]
  pagination: {
    page: number
    pageSize: number
    total: number
    totalPages: number
    hasMore: boolean
  }
}

export async function GET(req: NextRequest) {
  try {
    // Get authenticated student
    const payload = await requireAuth()
    const authenticatedStudentId = payload.studentId

    // SECURITY: Always use authenticated student ID from JWT, ignore any client-provided studentId
    const studentId = authenticatedStudentId

    // Get pagination parameters only
    const pageParam = req.nextUrl.searchParams.get("page")
    const pageSizeParam = req.nextUrl.searchParams.get("pageSize")

    // Pagination parameters
    const page = pageParam ? Math.max(1, parseInt(pageParam, 10)) : 1
    const pageSize = pageSizeParam
      ? Math.min(100, Math.max(1, parseInt(pageSizeParam, 10)))
      : 30 // Default: 30 messages per page
    const skip = (page - 1) * pageSize

    // Check cache first
    const cacheKey = `chat-history:${studentId}:${page}:${pageSize}`
    const cached = await getCached<PaginatedChatHistory>(cacheKey)
    
    if (cached) {
      return successResponse<PaginatedChatHistory>(cached)
    }

    // OPTIMIZATION: requireAuth() a déjà vérifié que l'étudiant existe via JWT
    // Pas besoin de re-vérifier ici (évite une requête DB inutile)

    // Get total count for pagination
    const total = await prisma.chatMessage.count({
      where: { studentId },
    })

    // Get paginated messages with optimized select
    const messages = await prisma.chatMessage.findMany({
      where: { studentId },
      select: {
        id: true,
        sender: true,
        text: true,
        createdAt: true,
        // Exclude studentId if not needed in response
      },
      orderBy: { createdAt: "desc" }, // Most recent first
      skip,
      take: pageSize,
    })

    // Reverse to show oldest first in the page
    const historyMessages: ChatHistoryMessage[] = messages
      .reverse()
      .map((msg) => ({
        id: msg.id,
        sender: (msg.sender.toLowerCase() === "user" ? "user" : "assistant") as "user" | "assistant",
        text: msg.text,
        createdAt: msg.createdAt.toISOString(),
      }))

    const totalPages = Math.ceil(total / pageSize)

    const response: PaginatedChatHistory = {
      messages: historyMessages,
      pagination: {
        page,
        pageSize,
        total,
        totalPages,
        hasMore: page < totalPages,
      },
    }

    // Cache for 2 minutes (chat history changes more frequently)
    await setCached(cacheKey, response, 120)

    return successResponse<PaginatedChatHistory>(response)
  } catch (error) {
    if (error instanceof NotFoundError || error instanceof ValidationError) {
      return errorResponse(error.message, error.statusCode, error.code)
    }
    logger.error("[chat/history] ERROR", error)
    return errorResponse("Erreur lors de la récupération de l'historique.", 500)
  }
}

