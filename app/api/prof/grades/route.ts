/**
 * Notes des étudiants pour les modules enseignés par le professeur connecté
 * GET: ?classId=&moduleName= → config (numGrades), liste étudiants avec grades: [{ gradeIndex, value }]
 * PUT: body { classId, moduleName, grades: [{ studentId, grades: [{ gradeIndex, value }] }] } → enregistre
 */

import { type NextRequest } from "next/server"
import { requireProfessor } from "@/lib/prof-auth"
import { prisma } from "@/database/db"
import { successResponse, errorResponse } from "@/lib/api-response"
import { logger } from "@/lib/logger"
import { rosterForClasses, rosterStudentIds } from "@/lib/subjects/groups"
import { z } from "zod"
import { enqueueMassarGrade } from "@/lib/massar/queue"

const putSchema = z.object({
  classId: z.number().int().positive(),
  moduleName: z.string().min(1, "Module requis"),
  semester: z.number().int().min(1).max(2),
  grades: z.array(z.object({
    studentId: z.number().int().positive(),
    grades: z.array(z.object({
      gradeIndex: z.number().int().min(1).max(10),
      value: z.number().min(0).max(20),
    })),
  })),
})

export async function GET(req: NextRequest) {
  try {
    const payload = await requireProfessor()
    const classIdParam = req.nextUrl.searchParams.get("classId")
    const moduleName = req.nextUrl.searchParams.get("moduleName")?.trim()
    const semesterParam = req.nextUrl.searchParams.get("semester")
    const semester = semesterParam === "2" ? 2 : 1
    if (!classIdParam || !moduleName) {
      return successResponse({ grades: [], semester: 1 })
    }
    const classId = parseInt(classIdParam, 10)
    if (isNaN(classId)) return errorResponse("classId invalide", 400)

    const admin = await prisma.admin.findUnique({
      where: { id: payload.adminId },
      select: { modules: true },
    })
    const modulesList = (admin?.modules ?? "").split(",").map((m) => m.trim()).filter(Boolean)
    const competence = await prisma.schoolSubjectTeacher.findFirst({ where: { professorId: payload.adminId, subject: { name: moduleName, classes: { some: { id: classId } } } } })
    if (!modulesList.includes(moduleName) && !competence) {
      return errorResponse("Vous n'enseignez pas ce module.", 403)
    }
    const hasSlot = await prisma.classScheduleSlot.findFirst({
      where: { classId, professorId: payload.adminId },
    })
    if (!hasSlot) {
      return errorResponse("Vous n'avez pas de créneau dans ce groupe.", 403)
    }

    const config = await prisma.moduleGradeConfig.findUnique({
      where: {
        professorId_classId_moduleName: {
          professorId: payload.adminId,
          classId,
          moduleName,
        },
      },
    })
    const numGrades = config?.numGrades ?? 1

    const students = (await rosterForClasses([classId])).map((student) => ({
      id: student.id,
      firstName: student.firstName,
      lastName: student.lastName,
    }))
    const grades = await prisma.studentGrade.findMany({
      where: {
        professorId: payload.adminId,
        moduleName,
        semester,
        studentId: { in: students.map((s) => s.id) },
      },
      select: { studentId: true, gradeIndex: true, value: true },
    })
    const gradesByStudent: Record<number, { gradeIndex: number; value: number }[]> = {}
    for (const s of students) gradesByStudent[s.id] = []
    for (const g of grades) {
      gradesByStudent[g.studentId].push({ gradeIndex: g.gradeIndex, value: g.value })
    }
    for (const arr of Object.values(gradesByStudent)) arr.sort((a, b) => a.gradeIndex - b.gradeIndex)

    return successResponse({
      numGrades,
      configSet: !!config,
      semester,
      students: students.map((s) => ({
        id: s.id,
        firstName: s.firstName,
        lastName: s.lastName,
        grades: gradesByStudent[s.id] ?? [],
      })),
    })
  } catch (e) {
    logger.error("[prof/grades] GET Error", { error: e })
    return errorResponse("Erreur lors de la récupération des notes", 500)
  }
}

export async function PUT(req: NextRequest) {
  try {
    const payload = await requireProfessor()
    const body = await req.json()
    const parsed = putSchema.safeParse(body)
    if (!parsed.success) {
      const msg = parsed.error.errors[0]?.message ?? "Données invalides"
      return errorResponse(msg, 400)
    }
    const { classId, moduleName, semester, grades } = parsed.data

    const admin = await prisma.admin.findUnique({
      where: { id: payload.adminId },
      select: { modules: true },
    })
    const modulesList = (admin?.modules ?? "").split(",").map((m) => m.trim()).filter(Boolean)
    const competence = await prisma.schoolSubjectTeacher.findFirst({ where: { professorId: payload.adminId, subject: { name: moduleName, classes: { some: { id: classId } } } } })
    if (!modulesList.includes(moduleName) && !competence) {
      return errorResponse("Vous n'enseignez pas ce module.", 403)
    }
    const hasSlot = await prisma.classScheduleSlot.findFirst({
      where: { classId, professorId: payload.adminId },
    })
    if (!hasSlot) {
      return errorResponse("Vous n'avez pas de créneau dans ce groupe.", 403)
    }

    const allowedIds = new Set(await rosterStudentIds(classId))
    let count = 0
    for (const row of grades) {
      if (!allowedIds.has(row.studentId)) {
        return errorResponse(`Étudiant ${row.studentId} n'appartient pas à ce groupe.`, 400)
      }
      for (const g of row.grades) {
        const saved = await prisma.studentGrade.upsert({
          where: {
            studentId_professorId_moduleName_semester_gradeIndex: {
              studentId: row.studentId,
              professorId: payload.adminId,
              moduleName,
              semester,
              gradeIndex: g.gradeIndex,
            },
          },
          create: {
            studentId: row.studentId,
            professorId: payload.adminId,
            moduleName,
            semester,
            gradeIndex: g.gradeIndex,
            value: g.value,
          },
          update: { value: g.value },
          select: { id: true },
        })
        enqueueMassarGrade({
          studentId: row.studentId,
          gradeId: saved.id,
          moduleName,
          semester,
          gradeIndex: g.gradeIndex,
          value: g.value,
        }).catch((err) => logger.error("[massar] grade sync", { error: err }))
        count++
      }
    }
    return successResponse({ saved: count })
  } catch (e) {
    logger.error("[prof/grades] PUT Error", { error: e })
    return errorResponse("Erreur lors de l'enregistrement des notes", 500)
  }
}
