import { requireProfessor } from "@/lib/prof-auth"
import { prisma } from "@/database/db"
import { successResponse, errorResponse } from "@/lib/api-response"
import { logger } from "@/lib/logger"
import { formatOrientationPost } from "@/lib/orientation/format"

export async function GET() {
  try {
    await requireProfessor()
    const posts = await prisma.orientationPost.findMany({
      where: { status: "PUBLISHED", visibilityTeachers: true },
      include: { attachments: true },
      orderBy: [{ publishedAt: "desc" }, { createdAt: "desc" }],
    })

    const questions = await prisma.orientationQuestion.findMany({
      where: { status: "OPEN" },
      include: {
        student: { select: { firstName: true, lastName: true, annee: true } },
        post: { select: { title: true } },
      },
      orderBy: { createdAt: "desc" },
      take: 50,
    })

    return successResponse({
      posts: posts.map(formatOrientationPost),
      openQuestions: questions.map((q) => ({
        id: q.id,
        postTitle: q.post.title,
        studentName: `${q.student.firstName} ${q.student.lastName}`,
        annee: q.student.annee,
        question: q.question,
        createdAt: q.createdAt.toISOString(),
      })),
    })
  } catch (e) {
    logger.error("[prof/orientation] GET", { error: e })
    return errorResponse("Erreur chargement orientation", 500)
  }
}
