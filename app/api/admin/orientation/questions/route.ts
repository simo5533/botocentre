import { type NextRequest } from "next/server"
import { requireAdmin } from "@/lib/admin-auth"
import { prisma } from "@/database/db"
import { successResponse, errorResponse } from "@/lib/api-response"
import { logger } from "@/lib/logger"
import { answerQuestionSchema } from "@/lib/orientation/schemas"

export async function GET(req: NextRequest) {
  try {
    await requireAdmin()
    const status = req.nextUrl.searchParams.get("status") ?? undefined
    const rows = await prisma.orientationQuestion.findMany({
      where: status ? { status } : {},
      include: {
        student: { select: { id: true, firstName: true, lastName: true, annee: true } },
        parent: { select: { id: true, firstName: true, lastName: true, email: true } },
        post: { select: { id: true, title: true } },
        answeredBy: { select: { id: true, firstName: true, lastName: true } },
      },
      orderBy: { createdAt: "desc" },
    })
    return successResponse(
      rows.map((q) => ({
        id: q.id,
        postId: q.postId,
        postTitle: q.post.title,
        studentId: q.studentId,
        studentName: `${q.student.firstName} ${q.student.lastName}`,
        parentId: q.parentId,
        question: q.question,
        answer: q.answer,
        status: q.status,
        answeredByName: q.answeredBy
          ? [q.answeredBy.firstName, q.answeredBy.lastName].filter(Boolean).join(" ")
          : null,
        createdAt: q.createdAt.toISOString(),
        updatedAt: q.updatedAt.toISOString(),
      })),
    )
  } catch (e) {
    logger.error("[admin/orientation/questions] GET", { error: e })
    return errorResponse("Erreur chargement questions", 500)
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const admin = await requireAdmin()
    const body = await req.json()
    const id = Number(body.id)
    if (!Number.isFinite(id)) return errorResponse("ID requis", 400)

    const parsed = answerQuestionSchema.safeParse(body)
    if (!parsed.success) {
      return errorResponse(parsed.error.errors.map((x) => x.message).join("; "), 400)
    }

    const updated = await prisma.orientationQuestion.update({
      where: { id },
      data: {
        answer: parsed.data.answer.trim(),
        status: parsed.data.status,
        answeredByAdminId: admin.adminId,
      },
    })
    return successResponse({ id: updated.id, status: updated.status })
  } catch (e) {
    logger.error("[admin/orientation/questions] PATCH", { error: e })
    return errorResponse("Erreur réponse question", 500)
  }
}
