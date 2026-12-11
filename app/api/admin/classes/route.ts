import { createCentreGroup } from "@/lib/centre/groups"
import { CentreRuleError } from "@/lib/centre/billing"
import { occupiedSeatsByClass } from "@/lib/subjects/groups"
import { getCurrentSchoolYear } from "@/lib/school-year"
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
  subjectId: z.number().int().positive(),
  weeklySessions: z.number().int().min(1).max(7).default(2),
  sessionMinutes: z.number().int().min(30).max(240).default(60),
  filiere: z.enum(NIVEAUX).optional(),
  annee: z.string().refine((v) => !v || TOUTES_ANNEES.includes(v), { message: "Année invalide" }).optional().nullable(),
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
    const schoolYear = await getCurrentSchoolYear(prisma)
    const classes = await prisma.classe.findMany({
      where: {
        OR: [{ schoolYear }, { schoolYear: null }],
        ...(annee ? { annee } : {}),
        ...(filiere ? { filiere } : {}),
      },
      orderBy: { name: "asc" },
      include: {
        _count: { select: { students: true } },
      },
    })
    const occupied = await occupiedSeatsByClass(classes.map(c => c.id))
    const items = classes.map((c) => ({
      id: c.id,
      name: c.name,
      filiere: c.filiere,
      annee: c.annee,
      capacity: c.capacity,
      subjectId: c.subjectId,
      schoolYear: c.schoolYear,
      weeklySessions: c.weeklySessions,
      sessionMinutes: c.sessionMinutes,
      studentCount: occupied.get(c.id) ?? 0,
      referenceMonthlyFee: c.referenceMonthlyFee != null ? c.referenceMonthlyFee.toString() : null,
      createdAt: c.createdAt,
      updatedAt: c.updatedAt,
    }))
    return successResponse(items)
  } catch (error) {
    logger.error("[admin/classes] GET Error", { error })
    return errorResponse("Erreur lors de la récupération des groupes", 500)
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
    const classe = await createCentreGroup({ subjectId: parsed.data.subjectId, annee: parsed.data.annee ?? "", capacity: parsed.data.capacity, weeklySessions: parsed.data.weeklySessions, sessionMinutes: parsed.data.sessionMinutes })
    return successResponse(
      {
        ...classe,
        studentCount: 0,
        referenceMonthlyFee: classe.referenceMonthlyFee != null ? classe.referenceMonthlyFee.toString() : null,
      },
      201
    )
  } catch (error) {
    if (error instanceof CentreRuleError) return errorResponse(error.message, 400)
    logger.error("[admin/classes] POST Error", { error })
    return errorResponse("Erreur lors de la création du groupe", 500)
  }
}
