/**
 * API Admin Config : lecture / écriture de la config app (ex. pays par défaut, année scolaire).
 */

import { type NextRequest } from "next/server"
import { requireAdmin, requireSuperAdmin } from "@/lib/admin-auth"
import { prisma } from "@/database/db"
import { successResponse, errorResponse } from "@/lib/api-response"
import { COUNTRY_NAMES, CITIES_BY_COUNTRY, getAvailableCountries } from "@/lib/cities-by-country"
import { getCurrentSchoolYear, computeCurrentSchoolYear, isValidSchoolYear } from "@/lib/school-year"

/** Période courante : "1" = Semestre 1, "2" = Semestre 2, "fin_annee" = Fin d'année (note globale) */
const PERIOD_KEYS = ["1", "2", "fin_annee"] as const

/** Règle d'absences : à partir de X absences non justifiées → libellé (ex. conseil de discipline) */
export type AbsenceRule = { minAbsences: number; label: string }

function parseAbsenceRules(value: string | null): AbsenceRule[] {
  if (!value || !value.trim()) return []
  try {
    const parsed = JSON.parse(value) as unknown
    if (!Array.isArray(parsed)) return []
    return (parsed as AbsenceRule[]).filter(
      (r) => typeof r?.minAbsences === "number" && typeof r?.label === "string" && r.minAbsences >= 0
    ).sort((a, b) => a.minAbsences - b.minAbsences)
  } catch {
    return []
  }
}

export async function GET() {
  try {
    await requireAdmin()
    const [countryRow, schoolYearRow, periodRow, absenceRulesRow, schoolYear] = await Promise.all([
      prisma.appConfig.findUnique({ where: { key: "defaultCountry" } }),
      prisma.appConfig.findUnique({ where: { key: "currentSchoolYear" } }),
      prisma.appConfig.findUnique({ where: { key: "currentPeriod" } }),
      prisma.appConfig.findUnique({ where: { key: "absenceRules" } }),
      getCurrentSchoolYear(prisma),
    ])
    const defaultCountry = (countryRow?.value ?? "MA").toUpperCase()
    const currentPeriod = periodRow?.value && PERIOD_KEYS.includes(periodRow.value as (typeof PERIOD_KEYS)[number])
      ? periodRow.value
      : "1"
    const absenceRules = parseAbsenceRules(absenceRulesRow?.value ?? null)
    return successResponse({
      defaultCountry,
      countryName: COUNTRY_NAMES[defaultCountry] ?? "Maroc",
      availableCountries: getAvailableCountries(),
      currentSchoolYear: schoolYear,
      storedSchoolYear: schoolYearRow?.value ?? null,
      computedSchoolYear: computeCurrentSchoolYear(),
      currentPeriod,
      absenceRules,
    })
  } catch (e) {
    return errorResponse(e instanceof Error ? e.message : "Erreur", 401)
  }
}

export async function PATCH(req: NextRequest) {
  try {
    await requireSuperAdmin()
    const body = await req.json()
    const result: { defaultCountry?: string; currentSchoolYear?: string; storedSchoolYear?: string | null; currentPeriod?: string; absenceRules?: AbsenceRule[] } = {}

    if (body?.defaultCountry !== undefined) {
      const value = typeof body.defaultCountry === "string" ? body.defaultCountry.trim().toUpperCase() : ""
      if (!value || !(value in CITIES_BY_COUNTRY)) {
        return errorResponse("Pays non reconnu. Choisissez un pays de la liste.", 400)
      }
      await prisma.appConfig.upsert({
        where: { key: "defaultCountry" },
        update: { value },
        create: { key: "defaultCountry", value },
      })
      result.defaultCountry = value
    }

    if (body?.currentSchoolYear !== undefined) {
      const raw = body.currentSchoolYear
      const value = typeof raw === "string" ? raw.trim() : ""
      if (!value) {
        await prisma.appConfig.deleteMany({ where: { key: "currentSchoolYear" } })
        result.currentSchoolYear = computeCurrentSchoolYear()
        result.storedSchoolYear = null
      } else if (!isValidSchoolYear(value)) {
        return errorResponse("Année scolaire invalide. Format attendu : 2024-2025", 400)
      } else {
        await prisma.appConfig.upsert({
          where: { key: "currentSchoolYear" },
          update: { value },
          create: { key: "currentSchoolYear", value },
        })
        result.currentSchoolYear = value
        result.storedSchoolYear = value
      }
    }

    if (body?.currentPeriod !== undefined) {
      const value = typeof body.currentPeriod === "string" ? body.currentPeriod.trim() : ""
      if (value && PERIOD_KEYS.includes(value as (typeof PERIOD_KEYS)[number])) {
        await prisma.appConfig.upsert({
          where: { key: "currentPeriod" },
          update: { value },
          create: { key: "currentPeriod", value },
        })
        result.currentPeriod = value
      }
    }

    if (body?.absenceRules !== undefined) {
      const raw = body.absenceRules
      const rules: AbsenceRule[] = Array.isArray(raw)
        ? (raw as AbsenceRule[]).filter(
            (r) => r != null && typeof r.minAbsences === "number" && typeof r.label === "string" && r.minAbsences >= 0
          ).sort((a, b) => a.minAbsences - b.minAbsences)
        : []
      await prisma.appConfig.upsert({
        where: { key: "absenceRules" },
        update: { value: JSON.stringify(rules) },
        create: { key: "absenceRules", value: JSON.stringify(rules) },
      })
      result.absenceRules = rules
    }

    return successResponse(result)
  } catch (e) {
    return errorResponse(e instanceof Error ? e.message : "Erreur", 500)
  }
}
