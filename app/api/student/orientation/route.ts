import { type NextRequest } from "next/server"
import { requireAuth } from "@/lib/auth"
import { prisma } from "@/database/db"
import { successResponse, errorResponse } from "@/lib/api-response"
import { logger } from "@/lib/logger"
import { filterPostsForStudent, buildStudentPostWhere } from "@/lib/orientation/access"
import { formatOrientationPost } from "@/lib/orientation/format"

export async function GET(req: NextRequest) {
  try {
    const payload = await requireAuth()
    const student = await prisma.student.findUnique({
      where: { id: payload.studentId },
      select: { id: true, filiere: true, annee: true },
    })
    if (!student) return errorResponse("Étudiant introuvable", 404)

    const category = req.nextUrl.searchParams.get("category") ?? undefined
    const posts = await prisma.orientationPost.findMany({
      where: {
        ...buildStudentPostWhere(student),
        ...(category ? { category } : {}),
      },
      include: {
        attachments: true,
        readStatuses: { where: { studentId: student.id }, select: { readAt: true } },
        understandingStatuses: { where: { studentId: student.id }, select: { status: true, helpType: true } },
      },
      orderBy: [{ publishedAt: "desc" }, { createdAt: "desc" }],
    })

    const filtered = filterPostsForStudent(posts, student)
    return successResponse(
      filtered.map((p) => ({
        ...formatOrientationPost(p),
        readAt: p.readStatuses[0]?.readAt?.toISOString() ?? null,
        myUnderstanding: p.understandingStatuses[0]?.status ?? null,
        myHelpType: p.understandingStatuses[0]?.helpType ?? null,
      })),
    )
  } catch (e) {
    logger.error("[student/orientation] GET", { error: e })
    return errorResponse("Erreur chargement annonces", 500)
  }
}
