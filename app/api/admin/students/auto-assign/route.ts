/**
 * Assignation automatique des étudiants déjà inscrits (sans classe) vers les classes
 * selon filière + année. Remplit les classes qui ont de la place.
 * POST: aucun body → assigne tous les étudiants avec classId null à une classe correspondante
 */

import { type NextRequest } from "next/server"
import { requireAdmin } from "@/lib/admin-auth"
import { prisma } from "@/database/db"
import { successResponse, errorResponse } from "@/lib/api-response"
import { logger } from "@/lib/logger"

export async function POST(_req: NextRequest) {
  try {
    await requireAdmin()

    const unassigned = await prisma.student.findMany({
      where: { classId: null },
      select: { id: true, filiere: true, annee: true },
      orderBy: { createdAt: "asc" },
    })

    if (unassigned.length === 0) {
      return successResponse({
        assigned: 0,
        message: "Aucun étudiant sans classe. Tous les étudiants inscrits sont déjà assignés.",
      })
    }

    const classes = await prisma.classe.findMany({
      select: { id: true, filiere: true, annee: true, capacity: true },
      orderBy: { name: "asc" },
    })

    const countByClass: Record<number, number> = {}
    const studentCounts = await prisma.student.groupBy({
      by: ["classId"],
      where: { classId: { not: null } },
      _count: { id: true },
    })
    for (const row of studentCounts) {
      if (row.classId != null) countByClass[row.classId] = row._count.id
    }

    let assigned = 0
    for (const student of unassigned) {
      const filiere = student.filiere?.trim()
      const annee = student.annee?.trim()
      if (!filiere || !annee) continue

      const candidate = classes.find(
        (c) =>
          (c.filiere ?? "") === filiere &&
          (c.annee ?? "") === annee &&
          (countByClass[c.id] ?? 0) < (c.capacity ?? 30)
      )
      if (!candidate) continue

      await prisma.student.update({
        where: { id: student.id },
        data: { classId: candidate.id },
      })
      countByClass[candidate.id] = (countByClass[candidate.id] ?? 0) + 1
      assigned++
    }

    logger.info("[admin/students/auto-assign] Auto-assigned students", { assigned, totalUnassigned: unassigned.length })
    return successResponse({
      assigned,
      totalUnassigned: unassigned.length,
      message:
        assigned === 0
          ? "Aucune place disponible dans les classes correspondantes (filière + année) pour les étudiants sans classe."
          : `${assigned} étudiant(s) assigné(s) à une classe. ${unassigned.length - assigned} restent sans classe (pas de place ou filière/année non renseignés).`,
    })
  } catch (e) {
    logger.error("[admin/students/auto-assign] POST Error", { error: e })
    return errorResponse("Erreur lors de l'assignation automatique", 500)
  }
}
