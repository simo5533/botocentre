import { requireAuth } from "@/lib/auth"
import { prisma } from "@/database/db"
import { successResponse, errorResponse } from "@/lib/api-response"
import { logger } from "@/lib/logger"

export async function GET() {
  try {
    const payload = await requireAuth()
    const [questions, meetings, understanding] = await Promise.all([
      prisma.orientationQuestion.findMany({
        where: { studentId: payload.studentId },
        include: { post: { select: { id: true, title: true } } },
        orderBy: { createdAt: "desc" },
      }),
      prisma.orientationMeetingRequest.findMany({
        where: { studentId: payload.studentId },
        include: { post: { select: { id: true, title: true } } },
        orderBy: { createdAt: "desc" },
      }),
      prisma.orientationUnderstandingStatus.findMany({
        where: { studentId: payload.studentId, status: { not: "UNDERSTOOD" } },
        include: { post: { select: { id: true, title: true } } },
        orderBy: { updatedAt: "desc" },
      }),
    ])

    return successResponse({
      questions: questions.map((q) => ({
        id: q.id,
        postId: q.postId,
        postTitle: q.post.title,
        question: q.question,
        answer: q.answer,
        status: q.status,
        createdAt: q.createdAt.toISOString(),
      })),
      meetings: meetings.map((m) => ({
        id: m.id,
        postId: m.postId,
        postTitle: m.post?.title ?? null,
        subject: m.subject,
        status: m.status,
        confirmedAt: m.confirmedAt?.toISOString() ?? null,
        meetingLink: m.meetingLink,
        meetingLocation: m.meetingLocation,
        adminResponse: m.adminResponse,
        createdAt: m.createdAt.toISOString(),
      })),
      helpRequests: understanding.map((u) => ({
        postId: u.postId,
        postTitle: u.post.title,
        status: u.status,
        helpType: u.helpType,
        message: u.message,
        updatedAt: u.updatedAt.toISOString(),
      })),
    })
  } catch (e) {
    logger.error("[student/orientation/mes-demandes] GET", { error: e })
    return errorResponse("Erreur chargement demandes", 500)
  }
}
