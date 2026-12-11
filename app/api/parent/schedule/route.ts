import { type NextRequest } from "next/server"
import { requireParent } from "@/lib/parent-auth"
import { prisma } from "@/database/db"
import { successResponse, errorResponse } from "@/lib/api-response"
import { logger } from "@/lib/logger"
import { scheduleSlotsForStudent } from "@/lib/subjects/groups"

/** Emploi du temps des classes des enfants du parent */
export async function GET(_req: NextRequest) {
  try {
    const payload = await requireParent(_req)
    const parent = await prisma.parent.findUnique({
      where: { id: payload.parentId },
      select: {
        students: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            classId: true,
            classe: { select: { id: true, name: true } },
          },
        },
      },
    })
    if (!parent) return errorResponse("Parent introuvable", 404)
    const personal = await Promise.all(
      parent.students.map(async (student) => ({
        studentId: student.id,
        ...(await scheduleSlotsForStudent(student.id)),
      })),
    )
    const slotsByStudent: Record<number, (typeof personal)[number]["slots"]> = {}
    const subjectsByStudent: Record<number, string[]> = {}
    for (const row of personal) {
      slotsByStudent[row.studentId] = row.slots
      subjectsByStudent[row.studentId] = row.subjects
    }
    return successResponse({
      students: parent.students,
      slotsByClass: {},
      groupsByStudent: {},
      slotsByStudent,
      subjectsByStudent,
    })
  } catch (e) {
    logger.error("[parent/schedule] Error", { error: e })
    return errorResponse("Erreur serveur", 500)
  }
}
