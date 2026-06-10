/**
 * Liste des absences des enfants du parent connecté
 * GET: ?studentId= (optionnel) — si absent, retourne les absences de tous les enfants
 */

import { type NextRequest } from "next/server"
import { requireParent } from "@/lib/parent-auth"
import { prisma } from "@/database/db"
import { successResponse, errorResponse } from "@/lib/api-response"
import { logger } from "@/lib/logger"

export async function GET(req: NextRequest) {
  try {
    const payload = await requireParent(req)
    const parentId = payload.parentId
    const studentIdParam = req.nextUrl.searchParams.get("studentId")

    const parent = await prisma.parent.findUnique({
      where: { id: parentId },
      select: { students: { select: { id: true } } },
    })
    if (!parent) return errorResponse("Parent introuvable", 404)

    const allowedStudentIds = parent.students.map((s) => s.id)
    if (allowedStudentIds.length === 0) {
      return successResponse({ absences: [], studentLateness: [], professorLateness: [], students: [] })
    }

    let studentIds: number[] = allowedStudentIds
    if (studentIdParam) {
      const id = parseInt(studentIdParam, 10)
      if (isNaN(id) || !allowedStudentIds.includes(id)) {
        return errorResponse("Étudiant non autorisé", 403)
      }
      studentIds = [id]
    }

    const absences = await prisma.classAbsence.findMany({
      where: { studentId: { in: studentIds } },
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
        student: {
          select: { id: true, firstName: true, lastName: true, classe: { select: { name: true } } },
        },
      },
    })

    const studentLateness = await prisma.classStudentLateness.findMany({
      where: { studentId: { in: studentIds } },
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
        student: {
          select: { id: true, firstName: true, lastName: true, classe: { select: { name: true } } },
        },
      },
    })

    const studentsWithClass = await prisma.student.findMany({
      where: { id: { in: studentIds } },
      select: { classId: true },
    })
    const childClassIds = [...new Set(studentsWithClass.map((s) => s.classId).filter((id): id is number => id != null))]

    const professorLateness =
      childClassIds.length > 0
        ? await prisma.classProfessorLateness.findMany({
            where: { slot: { classId: { in: childClassIds } } },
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
        : []

    const students = await prisma.student.findMany({
      where: { id: { in: allowedStudentIds } },
      select: { id: true, firstName: true, lastName: true, classe: { select: { name: true } } },
    })

    return successResponse({ absences, studentLateness, professorLateness, students })
  } catch (error) {
    logger.error("[parent/absences] GET Error", { error })
    return errorResponse("Erreur lors de la récupération des absences", 500)
  }
}
