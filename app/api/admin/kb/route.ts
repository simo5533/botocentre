/**
 * Admin Knowledge Base API Route
 * 
 * GET: List knowledge documents
 * POST: Create knowledge document
 */

import { type NextRequest } from "next/server"
import { requireAdmin } from "@/lib/admin-auth"
import { prisma } from "@/database/db"
import { successResponse, errorResponse } from "@/lib/api-response"
import { stripAnsi } from "@/lib/strip-ansi"
import { logger } from "@/lib/logger"
import { z } from "zod"

const createDocumentSchema = z.object({
  title: z.string().min(1, "Le titre est requis").max(200),
  content: z.string().min(1, "Le contenu est requis"),
  category: z.enum(["faq", "procedure", "regulation", "guide"]),
  source: z.string().url().optional().or(z.literal("")),
  metadata: z.record(z.any()).optional(),
})

export async function GET(req: NextRequest) {
  try {
    await requireAdmin()

    const { searchParams } = new URL(req.url)
    const page = parseInt(searchParams.get("page") || "1")
    const limit = parseInt(searchParams.get("limit") || "20")
    const category = searchParams.get("category") || ""
    const search = searchParams.get("search") || ""

    const skip = (page - 1) * limit

    // Build where clause
    const where: any = {}
    if (category) {
      where.category = category
    }
    if (search) {
      where.OR = [
        { title: { contains: search, mode: "insensitive" } },
        { content: { contains: search, mode: "insensitive" } },
      ]
    }

    const [documents, total] = await Promise.all([
      prisma.knowledgeDocument.findMany({
        where,
        skip,
        take: limit,
        include: {
          _count: {
            select: {
              chunks: true,
            },
          },
        },
        orderBy: { createdAt: "desc" },
      }),
      prisma.knowledgeDocument.count({ where }),
    ])

    // Get category stats
    const categoryStats = await prisma.knowledgeDocument.groupBy({
      by: ["category"],
      _count: true,
    })

    return successResponse({
      documents,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
      stats: categoryStats.reduce((acc, s) => {
        acc[s.category] = s._count
        return acc
      }, {} as Record<string, number>),
    })
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : "Erreur serveur"
    logger.error("[admin/kb] GET Error", {
      error: error instanceof Error ? error : new Error(String(error)),
    })
    return errorResponse(stripAnsi(errorMessage), 401)
  }
}

export async function POST(req: NextRequest) {
  try {
    await requireAdmin()

    const body = await req.json()
    const validationResult = createDocumentSchema.safeParse(body)

    if (!validationResult.success) {
      const fields: Record<string, string[]> = {}
      validationResult.error.errors.forEach((err: { path: (string | number)[]; message: string }) => {
        const path = err.path.join(".")
        if (!fields[path]) fields[path] = []
        fields[path].push(err.message)
      })
      return errorResponse("Validation échouée", 400, "VALIDATION_ERROR", fields)
    }

    const { title, content, category, source, metadata } = validationResult.data

    const document = await prisma.knowledgeDocument.create({
      data: {
        title,
        content,
        category,
        source: source || null,
        metadata: metadata ? JSON.stringify(metadata) : null,
      },
      include: {
        _count: {
          select: {
            chunks: true,
          },
        },
      },
    })

    logger.info("[admin/kb] Document created", { documentId: document.id })

    return successResponse({ document }, 201)
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : "Erreur serveur"
    logger.error("[admin/kb] POST Error", {
      error: error instanceof Error ? error : new Error(String(error)),
    })
    return errorResponse(stripAnsi(errorMessage), 500)
  }
}

