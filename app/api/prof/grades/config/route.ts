/**
 * Configuration du nombre de notes par module/classe (professeur)
 * GET: ?classId=&moduleName= → { numGrades } ou null
 * PUT: body { classId, moduleName, numGrades } → crée ou met à jour
 */

import { type NextRequest } from "next/server"
import { requireProfessor } from "@/lib/prof-auth"
import { prisma } from "@/database/db"
import { successResponse, errorResponse } from "@/lib/api-response"
import { logger } from "@/lib/logger"
import { z } from "zod"

const putSchema = z.object({
  classId: z.number().int().positive(),
  moduleName: z.string().min(1),
  numGrades: z.number().int().min(1).max(10),
})

export async function GET(req: NextRequest) {
  try {
    const payload = await requireProfessor()
    const classIdParam = req.nextUrl.searchParams.get("classId")
    const moduleName = req.nextUrl.searchParams.get("moduleName")?.trim()
    if (!classIdParam || !moduleName) {
      return successResponse({ config: null })
    }
    const classId = parseInt(classIdParam, 10)
    if (isNaN(classId)) return errorResponse("classId invalide", 400)

    const admin = await prisma.admin.findUnique({
      where: { id: payload.adminId },
      select: { modules: true },
    })
    const modulesList = (admin?.modules ?? "").split(",").map((m) => m.trim()).filter(Boolean)
    const competence = await prisma.schoolSubjectTeacher.findFirst({ where: { professorId: payload.adminId, subject: { name: moduleName, classes: { some: { id: classId } } } } })
    if (!modulesList.includes(moduleName) && !competence) return errorResponse("Vous n'enseignez pas ce module.", 403)
    const hasSlot = await prisma.classScheduleSlot.findFirst({
      where: { classId, professorId: payload.adminId },
    })
    if (!hasSlot) return errorResponse("Vous n'avez pas de créneau dans ce groupe.", 403)

    const config = await prisma.moduleGradeConfig.findUnique({
      where: {
        professorId_classId_moduleName: {
          professorId: payload.adminId,
          classId,
          moduleName,
        },
      },
    })
    return successResponse({ config: config ? { numGrades: config.numGrades } : null })
  } catch (e) {
    logger.error("[prof/grades/config] GET Error", { error: e })
    return errorResponse("Erreur", 500)
  }
}

export async function PUT(req: NextRequest) {
  try {
    const payload = await requireProfessor()
    const body = await req.json()
    const parsed = putSchema.safeParse(body)
    if (!parsed.success) {
      return errorResponse(parsed.error.errors[0]?.message ?? "Données invalides", 400)
    }
    const { classId, moduleName, numGrades } = parsed.data

    const admin = await prisma.admin.findUnique({
      where: { id: payload.adminId },
      select: { modules: true },
    })
    const modulesList = (admin?.modules ?? "").split(",").map((m) => m.trim()).filter(Boolean)
    const competence = await prisma.schoolSubjectTeacher.findFirst({ where: { professorId: payload.adminId, subject: { name: moduleName, classes: { some: { id: classId } } } } })
    if (!modulesList.includes(moduleName) && !competence) return errorResponse("Vous n'enseignez pas ce module.", 403)
    const hasSlot = await prisma.classScheduleSlot.findFirst({
      where: { classId, professorId: payload.adminId },
    })
    if (!hasSlot) return errorResponse("Vous n'avez pas de créneau dans ce groupe.", 403)

    await prisma.moduleGradeConfig.upsert({
      where: {
        professorId_classId_moduleName: {
          professorId: payload.adminId,
          classId,
          moduleName,
        },
      },
      create: { professorId: payload.adminId, classId, moduleName, numGrades },
      update: { numGrades },
    })
    return successResponse({ numGrades })
  } catch (e) {
    logger.error("[prof/grades/config] PUT Error", { error: e })
    return errorResponse("Erreur lors de l'enregistrement", 500)
  }
}
