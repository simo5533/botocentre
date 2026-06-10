/**
 * Liste des absences de l'étudiant connecté
 * GET: retourne les absences avec détail créneau (date, jour, heure, matière, justifiée)
 */

import { type NextRequest } from "next/server"
import { requireAuth } from "@/lib/auth"
import { prisma } from "@/database/db"
import { successResponse, errorResponse } from "@/lib/api-response"
import { logger } from "@/lib/logger"

export async function GET(_req: NextRequest) {
  try {
    const payload = await requireAuth()
    const studentId = payload.studentId
    if (!studentId) return errorResponse("Étudiant non authentifié", 401)

    const absences = await prisma.classAbsence.findMany({
      where: { studentId },
      orderBy: [{ date: "desc" }, { createdAt: "desc" }],
      include: {
        slot: {
          select: {
            id: true,
            dayOfWeek: true,
            startTime: true,
            endTime: true,
            subject: true,
            room: true,
            classe: { select: { name: true } },
          },
        },
      },
    })

    const studentLateness = await prisma.classStudentLateness.findMany({
      where: { studentId },
      orderBy: [{ date: "desc" }, { createdAt: "desc" }],
      include: {
        slot: {
          select: {
            id: true,
            dayOfWeek: true,
            startTime: true,
            endTime: true,
            subject: true,
            room: true,
            classe: { select: { name: true } },
          },
        },
      },
    })

    const student = await prisma.student.findUnique({
      where: { id: studentId },
      select: { classId: true },
    })
    let professorLateness: Awaited<ReturnType<typeof prisma.classProfessorLateness.findMany>> = []
    if (student?.classId) {
      professorLateness = await prisma.classProfessorLateness.findMany({
        where: { slot: { classId: student.classId } },
        orderBy: [{ date: "desc" }, { createdAt: "desc" }],
        include: {
          slot: {
            select: {
              id: true,
              dayOfWeek: true,
              startTime: true,
              endTime: true,
              subject: true,
              room: true,
              classe: { select: { name: true } },
            },
          },
          professor: { select: { firstName: true, lastName: true } },
        },
      })
    }

    return successResponse({ absences, studentLateness, professorLateness })
  } catch (error) {
    logger.error("[student/absences] GET Error", { error })
    return errorResponse("Erreur lors de la récupération des absences", 500)
  }
}
