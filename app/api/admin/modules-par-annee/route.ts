/**
 * Modules par niveau (Primaire / Collège / Lycée : CP, CE1, … Terminale)
 * GET: Liste des modules disponibles (issus des professeurs) + répartition par classe
 * PUT: Enregistrer les modules pour une classe donnée
 */

import { type NextRequest } from "next/server"
import { requireAdmin } from "@/lib/admin-auth"
import { prisma } from "@/database/db"
import { successResponse, errorResponse } from "@/lib/api-response"
import { logger } from "@/lib/logger"
import { z } from "zod"
import { TOUTES_ANNEES, getNiveauForAnnee, type Niveau } from "@/lib/school-levels"
import { buildModuleNiveauxRecord, mergeModuleNiveauxFromProfessors } from "@/lib/professor-modules"
import { ensureDefaultSubjectCatalog } from "@/lib/subjects/catalog"

const ANNEES_VALIDES = TOUTES_ANNEES as readonly string[]

const moduleItemSchema = z.object({
  moduleName: z.string().min(1),
  coefficient: z.number().int().min(1).max(20).default(1),
  heures: z.number().int().min(1).max(20).default(1),
  dureeSeanceHeures: z.number().int().min(1).max(4).default(1),
})
const putSchema = z.object({
  annee: z.string().refine((v) => ANNEES_VALIDES.includes(v), { message: "Année invalide" }),
  modules: z.array(moduleItemSchema).default([]),
})

export async function GET(_req: NextRequest) {
  try {
    await requireAdmin()

    const [profs, assignations] = await Promise.all([
      prisma.admin.findMany({
        where: { role: "PROFESSEUR" },
        select: { modules: true, modulesDetail: true, department: true },
      }),
      prisma.moduleParAnnee.findMany({
        orderBy: [{ annee: "asc" }, { moduleName: "asc" }],
      }),
    ])

    const profInputs = profs.map((p) => ({
      modules: p.modules,
      modulesDetail: p.modulesDetail,
      department: p.department,
    }))
    const moduleNiveaux = buildModuleNiveauxRecord(profInputs)
    await ensureDefaultSubjectCatalog()
    const catalogSubjects = await prisma.schoolSubject.findMany({
      where: { active: true, archivedAt: null },
      include: { offers: { select: { annee: true } } },
    })
    for (const subject of catalogSubjects) {
      const niveaux: Niveau[] = []
      for (const offer of subject.offers) {
        const niveau = getNiveauForAnnee(offer.annee)
        if (niveau && !niveaux.includes(niveau)) niveaux.push(niveau)
      }
      if (niveaux.length === 0) continue
      const key = Object.keys(moduleNiveaux).find((name) => name.toLowerCase() === subject.name.toLowerCase()) ?? subject.name
      const current = moduleNiveaux[key] ?? []
      moduleNiveaux[key] = [...current, ...niveaux.filter((niveau) => !current.includes(niveau))]
    }
    const availableModules = Object.keys(moduleNiveaux).sort((a, b) => a.localeCompare(b, "fr"))

    const parAnnee: Record<string, { moduleName: string; coefficient: number; heures: number; dureeSeanceHeures: number }[]> = {}
    for (const a of ANNEES_VALIDES) parAnnee[a] = []
    for (const row of assignations) {
      if (parAnnee[row.annee]) {
        parAnnee[row.annee].push({
          moduleName: row.moduleName,
          coefficient: row.coefficient ?? 1,
          heures: row.heures ?? 1,
          dureeSeanceHeures: row.dureeSeanceHeures ?? 1,
        })
      }
    }

    return successResponse({ availableModules, moduleNiveaux, parAnnee })
  } catch (e) {
    logger.error("[admin/modules-par-annee] GET Error", { error: e })
    return errorResponse("Erreur lors de la récupération des modules par année", 500)
  }
}

export async function PUT(req: NextRequest) {
  try {
    await requireAdmin()

    const body = await req.json()
    const parsed = putSchema.safeParse(body)
    if (!parsed.success) {
      const msg = parsed.error.errors[0]?.message ?? "Données invalides"
      return errorResponse(msg, 400)
    }

    const { annee, modules } = parsed.data

    const niveauClasse = getNiveauForAnnee(annee)
    if (!niveauClasse) {
      return errorResponse("Année invalide pour les modules.", 400)
    }

    const profInputs = await prisma.admin.findMany({
      where: { role: "PROFESSEUR" },
      select: { modules: true, modulesDetail: true, department: true },
    })
    const merged = mergeModuleNiveauxFromProfessors(
      profInputs.map((p) => ({
        modules: p.modules,
        modulesDetail: p.modulesDetail,
        department: p.department,
      }))
    )

    const raw = modules
      .map((m) => ({
        moduleName: m.moduleName.trim(),
        coefficient: m.coefficient,
        heures: m.heures,
        dureeSeanceHeures: m.dureeSeanceHeures ?? 1,
      }))
      .filter((m) => m.moduleName.length > 0)

    for (const m of raw) {
      const key = m.moduleName.trim().toLowerCase()
      const set = merged.get(key)
      if (!set || set.size === 0) {
        return errorResponse(
          `Aucun professeur ne propose le module «${m.moduleName}». Ajoutez-le dans Personnel ou vérifiez l'orthographe.`,
          400
        )
      }
      if (!set.has(niveauClasse)) {
        return errorResponse(
          `Le module «${m.moduleName}» n'est pas défini pour le cycle ${niveauClasse} (année «${annee}»). Cochez ce cycle pour cette matière chez un professeur.`,
          400
        )
      }
    }

    // Dédupliquer par moduleName (SQLite ne supporte pas skipDuplicates sur createMany)
    const seen = new Set<string>()
    const items = raw.filter((m) => {
      const key = m.moduleName.toLowerCase()
      if (seen.has(key)) return false
      seen.add(key)
      return true
    })

    await prisma.moduleParAnnee.deleteMany({ where: { annee } })
    if (items.length > 0) {
      await prisma.moduleParAnnee.createMany({
        data: items.map((m) => ({
          annee,
          moduleName: m.moduleName,
          coefficient: m.coefficient,
          heures: m.heures,
          dureeSeanceHeures: m.dureeSeanceHeures ?? 1,
        })),
      })
    }

    const updated = await prisma.moduleParAnnee.findMany({
      where: { annee },
      orderBy: { moduleName: "asc" },
    })

    return successResponse({
      annee,
      modules: updated.map((r) => ({
        moduleName: r.moduleName,
        coefficient: r.coefficient,
        heures: r.heures,
        dureeSeanceHeures: r.dureeSeanceHeures ?? 1,
      })),
    })
  } catch (e) {
    logger.error("[admin/modules-par-annee] PUT Error", { error: e })
    const msg = e instanceof Error ? e.message : String(e)
    const tableMissing =
      msg.includes("module_par_annee") || msg.includes("does not exist") || msg.includes("no such table")
    const hint = tableMissing
      ? " La table n'existe peut-être pas : exécutez « npx prisma migrate dev »."
      : process.env.NODE_ENV === "development"
        ? ` (${msg})`
        : ""
    return errorResponse("Erreur lors de l'enregistrement des modules pour cette année." + hint, 500)
  }
}
