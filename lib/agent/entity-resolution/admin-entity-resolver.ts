/**
 * Résolution d’entités admin — jamais de choix arbitraire si ambigu.
 */
import { prisma } from "@/database/db"

export type EntityKind =
  | "student"
  | "enrollment"
  | "classe"
  | "absence"
  | "attestation"
  | "calendarEvent"

export type EntityMatch = {
  id: number
  label: string
  meta: Record<string, string | number | null>
}

export type EntityResolutionResult =
  | { status: "resolved"; match: EntityMatch }
  | { status: "ambiguous"; matches: EntityMatch[]; message: string }
  | { status: "not_found"; message: string }
  | { status: "invalid"; message: string }

function studentLabel(s: {
  id: number
  firstName: string
  lastName: string
  email: string
  annee: string | null
}): EntityMatch {
  return {
    id: s.id,
    label: `${s.firstName} ${s.lastName}`.trim(),
    meta: { email: s.email, annee: s.annee, studentId: s.id },
  }
}

export async function resolveStudent(input: {
  studentId?: number | null
  email?: string | null
  nameQuery?: string | null
}): Promise<EntityResolutionResult> {
  if (input.studentId != null && Number.isFinite(input.studentId)) {
    const s = await prisma.student.findUnique({
      where: { id: input.studentId },
      select: { id: true, firstName: true, lastName: true, email: true, annee: true },
    })
    if (!s) return { status: "not_found", message: "Ressource introuvable ou inaccessible." }
    return { status: "resolved", match: studentLabel(s) }
  }

  if (input.email?.trim()) {
    const email = input.email.trim().toLowerCase()
    const s = await prisma.student.findFirst({
      where: { email },
      select: { id: true, firstName: true, lastName: true, email: true, annee: true },
    })
    if (!s) return { status: "not_found", message: "Ressource introuvable ou inaccessible." }
    return { status: "resolved", match: studentLabel(s) }
  }

  const q = input.nameQuery?.trim()
  if (!q) return { status: "invalid", message: "Identifiant, e-mail ou nom d’élève requis." }

  const parts = q.split(/\s+/).filter(Boolean)
  const candidates = await prisma.student.findMany({
    where:
      parts.length >= 2
        ? {
            OR: [
              {
                AND: [
                  { firstName: { contains: parts[0] } },
                  { lastName: { contains: parts.slice(1).join(" ") } },
                ],
              },
              {
                AND: [
                  { firstName: { contains: parts.slice(1).join(" ") } },
                  { lastName: { contains: parts[0] } },
                ],
              },
              { email: { contains: q } },
            ],
          }
        : {
            OR: [
              { firstName: { contains: q } },
              { lastName: { contains: q } },
              { email: { contains: q } },
            ],
          },
    take: 8,
    orderBy: [{ lastName: "asc" }, { firstName: "asc" }],
    select: {
      id: true,
      firstName: true,
      lastName: true,
      email: true,
      annee: true,
      classe: { select: { name: true } },
    },
  })

  if (candidates.length === 0) {
    return { status: "not_found", message: `Aucun élève trouvé pour « ${q} ».` }
  }

  const matches: EntityMatch[] = candidates.map((s) => ({
    id: s.id,
    label: `${s.firstName} ${s.lastName}`.trim(),
    meta: {
      email: s.email,
      annee: s.annee,
      studentId: s.id,
      className: s.classe?.name ?? null,
    },
  }))

  if (matches.length === 1) return { status: "resolved", match: matches[0]! }

  const lines = matches.map(
    (m, i) =>
      `${i + 1}. ${m.label} — ${m.meta.email}${m.meta.className ? ` — ${m.meta.className}` : m.meta.annee ? ` — ${m.meta.annee}` : ""}`,
  )
  return {
    status: "ambiguous",
    matches,
    message: `J’ai trouvé plusieurs élèves nommés « ${q} » :\n${lines.join("\n")}\nLequel souhaitez-vous sélectionner ? (indiquez le n° ou l’e-mail)`,
  }
}

export async function resolveEnrollment(enrollmentId: number): Promise<EntityResolutionResult> {
  const row = await prisma.studentEnrollmentRequest.findUnique({
    where: { id: enrollmentId },
    select: {
      id: true,
      firstName: true,
      lastName: true,
      email: true,
      status: true,
    },
  })
  if (!row) return { status: "not_found", message: "Ressource introuvable ou inaccessible." }
  return {
    status: "resolved",
    match: {
      id: row.id,
      label: `${row.firstName} ${row.lastName}`.trim(),
      meta: { email: row.email, status: row.status },
    },
  }
}

/** Normalise mois naturels → AAAA-MM */
export function normalizeYearMonth(raw: string | undefined | null, now = new Date()): string | null {
  if (!raw?.trim()) return null
  const s = raw.trim().toLowerCase()
  if (/^\d{4}-\d{2}$/.test(s)) return s
  if (/^(ce mois|ce mois-ci|this month|هاد الشهر)$/i.test(s)) {
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`
  }
  if (/^(mois précédent|last month|الشهر اللي فات)$/i.test(s)) {
    const d = new Date(now.getFullYear(), now.getMonth() - 1, 1)
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`
  }
  const months: Record<string, number> = {
    janvier: 1,
    january: 1,
    février: 2,
    fevrier: 2,
    february: 2,
    mars: 3,
    march: 3,
    avril: 4,
    april: 4,
    mai: 5,
    may: 5,
    juin: 6,
    june: 6,
    juillet: 7,
    july: 7,
    août: 8,
    aout: 8,
    august: 8,
    septembre: 9,
    september: 9,
    octobre: 10,
    october: 10,
    novembre: 11,
    november: 11,
    décembre: 12,
    decembre: 12,
    december: 12,
  }
  for (const [name, month] of Object.entries(months)) {
    const re = new RegExp(`${name}\\s*(\\d{4})?`, "i")
    const m = s.match(re)
    if (m) {
      const year = m[1] ? Number(m[1]) : now.getFullYear()
      return `${year}-${String(month).padStart(2, "0")}`
    }
  }
  return null
}

/** Normalise mode de paiement langage naturel */
export function normalizePaymentMethod(
  raw: string | undefined | null,
): "CASH" | "CHEQUE" | "TRANSFER" | "OTHER" | null {
  if (!raw?.trim()) return null
  const s = raw.trim().toLowerCase()
  if (["cash", "espèces", "especes", "espece", "نقدا", "نقد", "flous"].some((k) => s.includes(k))) {
    return "CASH"
  }
  if (["cheque", "chèque", "شيك"].some((k) => s.includes(k))) return "CHEQUE"
  if (["transfer", "virement", "تحويل"].some((k) => s.includes(k))) return "TRANSFER"
  if (["other", "autre", "أخرى"].some((k) => s.includes(k))) return "OTHER"
  if (["CASH", "CHEQUE", "TRANSFER", "OTHER"].includes(raw.trim().toUpperCase())) {
    return raw.trim().toUpperCase() as "CASH" | "CHEQUE" | "TRANSFER" | "OTHER"
  }
  return null
}
