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

const studentSelect = {
  id: true,
  firstName: true,
  lastName: true,
  email: true,
  annee: true,
  classe: { select: { name: true } },
} as const

function ciContains(value: string) {
  return { contains: value, mode: "insensitive" as const }
}

function ciEquals(value: string) {
  return { equals: value, mode: "insensitive" as const }
}

export function extractEmail(raw: string | null | undefined): string | null {
  if (!raw?.trim()) return null
  const m = raw.match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i)
  return m?.[0]?.toLowerCase() ?? null
}

/** Retire verbes / mots-outils pour ne garder que le nom. */
export function extractStudentNameQuery(raw: string | null | undefined): string | null {
  if (!raw?.trim()) return null
  const cleaned = raw
    .replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, " ")
    .replace(
      /(?:supprime[rz]?|delete|efface[rz]?|modifie[rz]?|update|ajoute[rz]?|ajout|crée[rz]?|creer|l['’]?élève|eleve|étudiant|etudiant|student|email|e-mail|mail|nom|prénom|prenom|montant|paiement|paiment|paye|payé|dirhams?|\b(?:dh|mad|dhs)\b|l['’]?absences?|absences?|justifi[ée]?e?s?|notes?|moyenne|aujourd['’]?hui|hier|today|yesterday|marque[rz]?|signale[rz]?|absent[es]?|\bune?\b|\bpour\b|\bà\b|\ba\b)\b/gi,
      " ",
    )
    .replace(/[#\d]+/g, " ")
    .replace(/[?,!;:()]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
  return cleaned.length >= 2 ? cleaned : null
}

export function studentLookupWhere(q: string) {
  const parts = q.split(/\s+/).filter(Boolean)
  const or: object[] = [
    { firstName: ciContains(q) },
    { lastName: ciContains(q) },
    { email: ciContains(q) },
  ]
  if (parts.length >= 2) {
    const first = parts[0]!
    const last = parts.slice(1).join(" ")
    or.push(
      { AND: [{ firstName: ciContains(first) }, { lastName: ciContains(last) }] },
      { AND: [{ firstName: ciContains(last) }, { lastName: ciContains(first) }] },
    )
  }
  return { OR: or }
}

export async function resolveStudentFromArgs(args: Record<string, unknown>): Promise<EntityResolutionResult> {
  const studentId =
    typeof args.studentId === "number"
      ? args.studentId
      : typeof args.studentId === "string" && /^\d+$/.test(args.studentId.trim())
        ? Number.parseInt(args.studentId, 10)
        : null
  const email = typeof args.email === "string" ? args.email : null
  const first = typeof args.firstName === "string" ? args.firstName.trim() : ""
  const last = typeof args.lastName === "string" ? args.lastName.trim() : ""
  const name =
    (typeof args.name === "string" && args.name.trim()) ||
    (typeof args.q === "string" && args.q.trim()) ||
    [first, last].filter(Boolean).join(" ") ||
    null
  return resolveStudent({ studentId, email, nameQuery: name })
}

export async function resolveStudent(input: {
  studentId?: number | null
  email?: string | null
  nameQuery?: string | null
}): Promise<EntityResolutionResult> {
  if (input.studentId != null && Number.isFinite(input.studentId)) {
    const s = await prisma.student.findUnique({
      where: { id: input.studentId },
      select: studentSelect,
    })
    if (!s) return { status: "not_found", message: "Aucun élève avec cet identifiant." }
    return { status: "resolved", match: studentLabel(s) }
  }

  const email = extractEmail(input.email) || extractEmail(input.nameQuery)
  if (email) {
    const s = await prisma.student.findFirst({
      where: { email: ciEquals(email) },
      select: studentSelect,
    })
    if (s) return { status: "resolved", match: studentLabel(s) }
  }

  const q = extractStudentNameQuery(input.nameQuery) || input.nameQuery?.trim()
  if (!q) {
    return {
      status: "not_found",
      message: email
        ? `Aucun élève avec l’e-mail ${email}.`
        : "Identifiant, e-mail ou nom d’élève requis.",
    }
  }

  const candidates = await prisma.student.findMany({
    where: studentLookupWhere(q),
    take: 8,
    orderBy: [{ lastName: "asc" }, { firstName: "asc" }],
    select: studentSelect,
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
