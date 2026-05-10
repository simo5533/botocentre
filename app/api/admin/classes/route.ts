/**
 * Admin Classes API
 * GET: List all classes (with student count)
 * POST: Create a class (name, capacity default 30)
 */

import { type NextRequest } from "next/server"
import { requireAdmin } from "@/lib/admin-auth"
import { prisma } from "@/database/db"
import { successResponse, errorResponse } from "@/lib/api-response"
import { logger } from "@/lib/logger"
import { z } from "zod"
import { TOUTES_ANNEES, NIVEAUX, getNiveauForAnnee } from "@/lib/school-levels"

const createClassSchema = z.object({
  filiere: z.enum(NIVEAUX).optional(),
  annee: z.string().refine((v) => !v || TOUTES_ANNEES.includes(v), { message: "Classe invalide" }).optional().nullable(),
  capacity: z.number().int().min(1).max(200).optional().default(30),
})

export async function GET(req: NextRequest) {
  try {
    await requireAdmin()
    const { searchParams } = req.nextUrl
    const annee = searchParams.get("annee")?.trim() || undefined
    const filiereRaw = searchParams.get("filiere")?.trim() || undefined
    const filiere =
      filiereRaw && (NIVEAUX as readonly string[]).includes(filiereRaw)
        ? filiereRaw
        : undefined
    const classes = await prisma.classe.findMany({
      where: {
        ...(annee ? { annee } : {}),
        ...(filiere ? { filiere } : {}),
      },
      orderBy: { name: "asc" },
      include: {
        _count: { select: { students: true } },
      },
    })
    const items = classes.map((c) => ({
      id: c.id,
      name: c.name,
      filiere: c.filiere,
      annee: c.annee,
      capacity: c.capacity,
      studentCount: c._count.students,
      referenceMonthlyFee: c.referenceMonthlyFee != null ? c.referenceMonthlyFee.toString() : null,
      createdAt: c.createdAt,
      updatedAt: c.updatedAt,
    }))
    return successResponse(items)
  } catch (error) {
    logger.error("[admin/classes] GET Error", { error })
    return errorResponse("Erreur lors de la récupération des classes", 500)
  }
}

export async function POST(req: NextRequest) {
  try {
    await requireAdmin()
    const body = await req.json()
    const parsed = createClassSchema.safeParse(body)
    if (!parsed.success) {
      const msg = parsed.error.errors.map((e) => e.message).join("; ")
      return errorResponse(msg, 400)
    }
    const { filiere, annee, capacity } = parsed.data
    const anneeVal = (annee && String(annee).trim()) || null
    const filiereTrim = (anneeVal ? getNiveauForAnnee(anneeVal) : null) ?? filiere ?? "Primaire"
    const count = await prisma.classe.count({
      where: {
        filiere: filiereTrim,
        ...(anneeVal ? { annee: anneeVal } : {}),
      },
    })
    const name = `${filiereTrim} ${count + 1}`
    const classe = await prisma.classe.create({
      data: {
        name,
        filiere: filiereTrim,
        annee: anneeVal,
        capacity,
      },
    })
    return successResponse(
      {
        ...classe,
        studentCount: 0,
        referenceMonthlyFee: classe.referenceMonthlyFee != null ? classe.referenceMonthlyFee.toString() : null,
      },
      201
    )
  } catch (error) {
    logger.error("[admin/classes] POST Error", { error })
    return errorResponse("Erreur lors de la création de la classe", 500)
  }
}
