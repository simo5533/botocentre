/**
 * Génération automatique d'étudiants pour une classe
 * POST: body { classId, count } → crée count étudiants dans la classe (emails uniques, mot de passe par défaut)
 */

import { type NextRequest } from "next/server"
import { requireAdmin } from "@/lib/admin-auth"
import { prisma } from "@/database/db"
import { successResponse, errorResponse } from "@/lib/api-response"
import { logger } from "@/lib/logger"
import { z } from "zod"
import bcrypt from "bcryptjs"
import { occupiedSeats } from "@/lib/subjects/groups"

const bodySchema = z.object({
  classId: z.number().int().positive(),
  count: z.number().int().min(1).max(100),
})

const DEFAULT_PASSWORD = "password123"

export async function POST(req: NextRequest) {
  try {
    await requireAdmin()
    const body = await req.json()
    const parsed = bodySchema.safeParse(body)
    if (!parsed.success) {
      return errorResponse(parsed.error.errors[0]?.message ?? "classId et count requis (count 1-100)", 400)
    }
    const { classId, count } = parsed.data

    const classe = await prisma.classe.findUnique({
      where: { id: classId },
      select: { id: true, name: true, filiere: true, annee: true, capacity: true },
    })
    if (!classe) return errorResponse("Groupe introuvable", 404)

    const currentCount = await occupiedSeats(classId)
    const available = Math.max(0, (classe.capacity ?? 30) - currentCount)
    if (count > available) {
      return errorResponse(
        `Ce groupe a encore ${available} place(s). Réduisez le nombre ou choisissez un autre groupe.`,
        400
      )
    }

    const filiere = classe.filiere ?? "Collège"
    const annee = classe.annee ?? "5ème"
    const prefix = `auto.${classId}.${Date.now()}`
    const hashedPassword = await bcrypt.hash(DEFAULT_PASSWORD, 10)

    const toCreate = Math.min(count, available)
    const created: { id: number; email: string }[] = []
    for (let i = 1; i <= toCreate; i++) {
      const email = `etudiant.${prefix}.${i}@test.local`
      const student = await prisma.student.create({
        data: {
          firstName: `Prénom${i}`,
          lastName: `Auto${i}`,
          email,
          password: hashedPassword,
          filiere,
          annee,
          classId,
        },
        select: { id: true, email: true },
      })
      created.push(student)
    }

    logger.info("[admin/students/generate] Generated students", { classId, count: toCreate })
    return successResponse({
      created: created.length,
      message: `${created.length} étudiant(s) créé(s). Connexion : etudiant.xxx@test.local / ${DEFAULT_PASSWORD}`,
    })
  } catch (e) {
    logger.error("[admin/students/generate] POST Error", { error: e })
    return errorResponse("Erreur lors de la génération des étudiants", 500)
  }
}
