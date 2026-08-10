/**
 * Création d’élève partagée (API admin + outils assistant IA).
 */

import bcrypt from "bcryptjs"
import { prisma } from "@/database/db"
import { getNiveauForAnnee, ANNEES_VALIDES, NIVEAUX } from "@/lib/school-levels"
import { logger } from "@/lib/logger"
import { z } from "zod"

/**
 * Sentinelle utilisée uniquement par l’assistant quand la classe n’est pas fournie.
 * Le formulaire admin continue d’exiger une année valide (ANNEES_VALIDES).
 */
export const UNASSIGNED_ANNEE = "Non assignée"
export const UNASSIGNED_FILIERE = "Non assigné"

export const createStudentInputSchema = z.object({
  firstName: z.string().trim().min(1).max(120),
  lastName: z.string().trim().min(1).max(120),
  email: z.string().trim().email().max(200),
  password: z.string().min(6).max(120).optional(),
  annee: z.string().trim().min(1),
  filiere: z.string().trim().optional(),
  classId: z.number().int().positive().optional().nullable(),
  phone: z.string().trim().max(80).optional().nullable(),
  fatherName: z.string().trim().max(200).optional().nullable(),
  motherName: z.string().trim().max(200).optional().nullable(),
  codeMassar: z.string().trim().max(50).optional().nullable(),
})

export type CreateStudentInput = z.infer<typeof createStudentInputSchema>

export type CreateStudentResult =
  | {
      ok: true
      student: {
        id: number
        firstName: string
        lastName: string
        email: string
        filiere: string | null
        annee: string | null
        classId: number | null
      }
      temporaryPassword: string
      passwordWasGenerated: boolean
    }
  | { ok: false; error: string; code?: string }

function parseDateOfBirthInput(value: string | null | undefined): Date | null | undefined {
  if (value === undefined) return undefined
  if (value === null || String(value).trim() === "") return null
  const d = new Date(String(value).trim())
  if (Number.isNaN(d.getTime())) return undefined
  return d
}

export async function createStudentRecord(
  raw: CreateStudentInput,
): Promise<CreateStudentResult> {
  const parsed = createStudentInputSchema.safeParse(raw)
  if (!parsed.success) {
    return {
      ok: false,
      code: "VALIDATION_ERROR",
      error: parsed.error.issues.map((i) => i.message).join("; "),
    }
  }

  let {
    firstName,
    lastName,
    email,
    password,
    annee,
    filiere,
    classId,
    phone,
    fatherName,
    motherName,
    codeMassar,
  } = parsed.data

  email = email.toLowerCase()
  const passwordWasGenerated = !password
  const temporaryPassword = password || `Eleve${Math.floor(100000 + Math.random() * 900000)}`

  const isUnassigned = annee === UNASSIGNED_ANNEE
  if (!isUnassigned && !(ANNEES_VALIDES as readonly string[]).includes(annee)) {
    return {
      ok: false,
      code: "INVALID_ANNEE",
      error: `Année/classe invalide. Exemples : ${(ANNEES_VALIDES as readonly string[]).slice(0, 8).join(", ")}…`,
    }
  }

  if (isUnassigned) {
    filiere = UNASSIGNED_FILIERE
  } else {
    filiere = getNiveauForAnnee(annee) ?? filiere ?? "Primaire"
    if (filiere && !(NIVEAUX as readonly string[]).includes(filiere as (typeof NIVEAUX)[number])) {
      filiere = getNiveauForAnnee(annee) ?? "Primaire"
    }
  }

  if (classId == null && !isUnassigned && filiere?.trim() && annee?.trim()) {
    const candidates = await prisma.classe.findMany({
      where: { filiere: filiere.trim(), annee: annee.trim() },
      include: { _count: { select: { students: true } } },
      orderBy: { name: "asc" },
    })
    const withRoom = candidates.filter((c) => (c._count?.students ?? 0) < (c.capacity ?? 30))
    if (withRoom.length > 0) {
      classId = withRoom[0].id
    }
  }

  if (classId != null) {
    const classe = await prisma.classe.findUnique({ where: { id: classId } })
    if (!classe) {
      return { ok: false, code: "CLASS_NOT_FOUND", error: "Classe introuvable" }
    }
    const count = await prisma.student.count({ where: { classId } })
    if (count >= classe.capacity) {
      return {
        ok: false,
        code: "CLASS_FULL",
        error: `Cette classe est complète (${classe.capacity} étudiants maximum).`,
      }
    }
  }

  const existing = await prisma.student.findUnique({ where: { email } })
  if (existing) {
    return { ok: false, code: "EMAIL_EXISTS", error: "Un étudiant avec cet email existe déjà" }
  }

  const hashedPassword = await bcrypt.hash(temporaryPassword, 10)

  try {
    const student = await prisma.student.create({
      data: {
        firstName,
        lastName,
        email,
        password: hashedPassword,
        filiere,
        annee,
        fatherName: fatherName?.trim() ? fatherName.trim() : null,
        motherName: motherName?.trim() ? motherName.trim() : null,
        codeMassar: codeMassar?.trim() ? codeMassar.trim() : null,
        phone: phone?.trim() ? phone.trim() : null,
        ...(classId != null && { classId }),
      },
      select: {
        id: true,
        firstName: true,
        lastName: true,
        email: true,
        filiere: true,
        annee: true,
        classId: true,
      },
    })

    logger.info("[createStudentRecord] created", { studentId: student.id, email })

    return {
      ok: true,
      student,
      temporaryPassword,
      passwordWasGenerated,
    }
  } catch (e) {
    logger.error("[createStudentRecord] failed", e)
    return {
      ok: false,
      code: "CREATE_FAILED",
      error: e instanceof Error ? e.message : "Création impossible",
    }
  }
}

/** @internal util export for API parity */
export { parseDateOfBirthInput }
