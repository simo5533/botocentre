/**
 * Résolution schoolId depuis la session — jamais depuis le body frontend.
 *
 * Réalité schéma (2026-08) : Student/paiements/absences n’ont pas de schoolId.
 * L’isolation inter-écoles métier n’est donc PAS encore enforceable sur ces tables.
 * schoolId sert à : contexte agent, audit, confirmations, fondation Admin.schoolId.
 */

import { prisma } from "@/database/db"

const DEFAULT_SLUG = "default"

export type TenantMode = "single_deployment" | "multi_school_partial"

export interface ResolvedSchoolContext {
  schoolId: number
  schoolSlug: string
  schoolName: string
  /** single_deployment = données métier non filtrables par école */
  tenantMode: TenantMode
  source: "admin.schoolId" | "default_school_ensured"
}

/** Assure une école par défaut (idempotent). */
export async function ensureDefaultSchool(): Promise<{ id: number; slug: string; name: string }> {
  const existing = await prisma.school.findUnique({ where: { slug: DEFAULT_SLUG } })
  if (existing) return existing
  return prisma.school.create({
    data: {
      slug: DEFAULT_SLUG,
      name: process.env.SCHOOL_DISPLAY_NAME || "BotoSchool",
      isActive: true,
    },
  })
}

/**
 * schoolId depuis Admin (session) ou école défaut — jamais AGENT_SCHOOL_ID métier.
 * @deprecatedEnv AGENT_SCHOOL_ID n’est plus lu pour la logique métier.
 */
export async function resolveSchoolFromAdminId(adminId: number): Promise<ResolvedSchoolContext> {
  const admin = await prisma.admin.findUnique({
    where: { id: adminId },
    select: { schoolId: true, school: { select: { id: true, slug: true, name: true } } },
  })

  if (admin?.schoolId && admin.school) {
    return {
      schoolId: admin.school.id,
      schoolSlug: admin.school.slug,
      schoolName: admin.school.name,
      tenantMode: "single_deployment",
      source: "admin.schoolId",
    }
  }

  const school = await ensureDefaultSchool()

  // Rattache l’admin à l’école défaut si schoolId null (migration douce)
  if (admin && admin.schoolId == null) {
    await prisma.admin.update({
      where: { id: adminId },
      data: { schoolId: school.id },
    }).catch(() => {
      // non bloquant
    })
  }

  return {
    schoolId: school.id,
    schoolSlug: school.slug,
    schoolName: school.name,
    tenantMode: "single_deployment",
    source: "default_school_ensured",
  }
}

/** Élève : pas de schoolId métier — école défaut (même fondation que l’admin). */
export async function resolveSchoolForStudent(): Promise<ResolvedSchoolContext> {
  const school = await ensureDefaultSchool()
  return {
    schoolId: school.id,
    schoolSlug: school.slug,
    schoolName: school.name,
    tenantMode: "single_deployment",
    source: "default_school_ensured",
  }
}
