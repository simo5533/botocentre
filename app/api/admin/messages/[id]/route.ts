/**
 * Admin Message Detail API Route
 * 
 * GET: Get all messages for a specific student
 */

import { type NextRequest } from "next/server"
import { requireAdmin } from "@/lib/admin-auth"
import { prisma } from "@/lib/db"
import { successResponse, errorResponse } from "@/lib/api-response"
import { logger } from "@/lib/logger"

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdmin()

    const { id: idParam } = await params
    const studentId = parseInt(idParam, 10)
    if (isNaN(studentId)) {
      return errorResponse('ID étudiant invalide', 400, 'INVALID_ID')
    }

    // Check if student exists
    const student = await prisma.student.findUnique({
      where: { id: studentId },
      select: {
        id: true,
        firstName: true,
        lastName: true,
        email: true,
        filiere: true,
        annee: true,
      },
    })

    if (!student) {
      return errorResponse('Étudiant non trouvé', 404, 'STUDENT_NOT_FOUND')
    }

    // Get all messages for this student
    const messages = await prisma.chatMessage.findMany({
      where: { studentId },
      orderBy: { createdAt: 'asc' },
      select: {
        id: true,
        sender: true,
        text: true,
        createdAt: true,
      },
    })

    return successResponse({
      student,
      messages,
    })
  } catch (error) {
    logger.error('[admin/messages/[id]] GET Error', {
      error: error instanceof Error ? error : new Error(String(error)),
    })
    return errorResponse('Erreur lors de la récupération des messages', 500)
  }
}

