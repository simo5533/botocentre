/**
 * Admin – Valider les notes (visible étudiant/parent)
 * POST: body { classId } OU { annee } → validatedAt = now()
 * annee = une des classes du système marocain (ex. "2ème année collège", "1ère Bac Sciences Mathématiques") → valide toutes les classes de cette année
 */

import { type NextRequest } from "next/server"
import { requireAdmin } from "@/lib/admin-auth"
import { prisma } from "@/database/db"
import { successResponse, errorResponse } from "@/lib/api-response"
import { logger } from "@/lib/logger"
import { notifyAllAdmins } from "@/lib/notifications/admin-notifications"
import { notifyStudents, notifyParentsOfStudents } from "@/lib/notifications/student-parent-notifications"
import { z } from "zod"

import { ANNEES_VALIDES } from "@/lib/school-levels"

const bodySchema = z.object({
  classId: z.number().int().positive().optional(),
  annee: z.enum(ANNEES_VALIDES as [string, ...string[]]).optional(),
  semester: z.union([z.literal(1), z.literal(2)]).optional(), // valider uniquement le semestre 1 ou 2 (bulletin S1 ou S2)
}).refine((d) => d.classId != null || d.annee != null, { message: "Indiquez classId ou annee" })

export async function POST(req: NextRequest) {
  try {
    const payload = await requireAdmin()
    const body = await req.json()
    const parsed = bodySchema.safeParse(body)
    if (!parsed.success) return errorResponse(parsed.error.errors[0]?.message ?? "classId ou annee requis", 400)
    const { classId, annee, semester } = parsed.data

    let studentIds: number[]
    if (annee != null) {
      const classes = await prisma.classe.findMany({
        where: { annee },
        select: { id: true },
      })
      const ids = classes.map((c) => c.id)
      const students = await prisma.student.findMany({
        where: { classId: { in: ids } },
        select: { id: true },
      })
      studentIds = students.map((s) => s.id)
      if (studentIds.length === 0) {
        return successResponse({ updated: 0, message: `Aucun étudiant en ${annee}.` })
      }
    } else if (classId != null) {
      const students = await prisma.student.findMany({
        where: { classId },
        select: { id: true },
      })
      studentIds = students.map((s) => s.id)
      if (studentIds.length === 0) {
        return successResponse({ updated: 0, message: "Aucun étudiant dans cette classe." })
      }
    } else {
      return errorResponse("classId ou annee requis", 400)
    }

    const result = await prisma.studentGrade.updateMany({
      where: {
        studentId: { in: studentIds },
        ...(semester != null ? { semester } : {}),
      },
      data: { validatedAt: new Date() },
    })

    const scope = annee != null ? annee : `classe #${classId}`
    const semesterLabel = semester != null ? ` semestre ${semester}` : ""
    await notifyAllAdmins({
      type: "bulletin",
      title: "Bulletin validé",
      message: `${result.count} note(s) validée(s) pour ${scope}${semesterLabel}.`,
      linkUrl: "/admin/bulletin",
      entityType: "StudentGrade",
      entityId: classId ?? undefined,
      excludeAdminId: payload.adminId,
    })
    await notifyStudents(studentIds, {
      type: "bulletin",
      title: "Bulletin validé",
      message: semester != null ? `Bulletin semestre ${semester} validé. Consultez votre espace Mes notes.` : "Vos notes ont été validées. Consultez votre espace Mes notes.",
      linkUrl: "/dashboard?section=notes",
      entityType: "StudentGrade",
      entityId: classId ?? undefined,
    })
    await notifyParentsOfStudents(studentIds, {
      type: "bulletin",
      title: "Bulletin validé",
      message: `Les notes ont été validées pour ${scope}${semesterLabel}. Vous pouvez les consulter.`,
    })

    return successResponse({ updated: result.count })
  } catch (e) {
    logger.error("[admin/bulletin/validate] POST Error", { error: e })
    return errorResponse("Erreur lors de la validation des notes", 500)
  }
}
