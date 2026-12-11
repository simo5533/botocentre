import { matchesEnrollmentSlot } from "@/lib/subjects/groups"
import { Prisma } from "@prisma/client"
import { prisma } from "@/database/db"
import { getCurrentSchoolYear } from "@/lib/school-year"
import { centreTransaction } from "@/lib/centre/transaction"

export const SUBJECT_ENROLLMENT_STATUSES = ["ACTIVE", "SUSPENDED", "STOPPED"] as const
export type SubjectEnrollmentStatus = (typeof SUBJECT_ENROLLMENT_STATUSES)[number]

export class SubjectRuleError extends Error {
  constructor(message: string) {
    super(message)
    this.name = "SubjectRuleError"
  }
}

export function isSubjectEnrollmentStatus(value: string): value is SubjectEnrollmentStatus {
  switch (value) {
    case "ACTIVE":
    case "SUSPENDED":
    case "STOPPED":
      return true
    default:
      return false
  }
}

export function canTransitionSubjectEnrollment(
  from: SubjectEnrollmentStatus,
  to: SubjectEnrollmentStatus,
): boolean {
  if (from === to) return true
  switch (from) {
    case "ACTIVE":
      return to === "SUSPENDED" || to === "STOPPED"
    case "SUSPENDED":
      return to === "ACTIVE" || to === "STOPPED"
    case "STOPPED":
      return to === "ACTIVE"
    default: {
      const exhaustive: never = from
      return exhaustive
    }
  }
}

export type SubjectEnrollmentResult = {
  enrollmentId: number
  subjectId: number
  studentId: number
  status: SubjectEnrollmentStatus
  feeAmount: string
  classId: number | null
  created: boolean
}

type EnrollInput = {
  studentId: number
  subjectId: number
  classId?: number | null
  schoolYear?: string
  bundleId?: number | null
  discountPercent?: number
}

export async function enrollStudentInSubject(input: EnrollInput): Promise<SubjectEnrollmentResult> {
  return centreTransaction(tx => enrollSubject(input, tx))
}

async function enrollSubject(input: EnrollInput, db: Prisma.TransactionClient): Promise<SubjectEnrollmentResult> {
  const schoolYear = await resolveSchoolYear(input.schoolYear, db)
  const student = await db.student.findUnique({
    where: { id: input.studentId },
    select: { id: true, archivedAt: true, annee: true, filiere: true, classId: true },
  })
  if (!student) throw new SubjectRuleError("Élève introuvable.")
  if (student.archivedAt) throw new SubjectRuleError("Ce dossier est archivé.")
  if (!student.annee?.trim()) throw new SubjectRuleError("L'année de l'élève n'est pas renseignée.")

  const subject = await db.schoolSubject.findUnique({ where: { id: input.subjectId } })
  if (!subject || !subject.active || subject.archivedAt) {
    throw new SubjectRuleError("Cette matière n'est pas disponible.")
  }

  const offers = await db.schoolSubjectOffer.findMany({ where: { subjectId: subject.id, annee: student.annee, filiere: { in: [student.filiere, ""] } } })
  if (!offers.length) throw new SubjectRuleError("Cette matière n'est pas proposée pour l'année de l'élève.")
  const tariff = await resolveTariff(subject.id, student.annee, student.filiere, schoolYear, db)
  const feeAmount = applyDiscount(tariff, input.discountPercent ?? 0)
  const classId = input.classId ?? null
  if (classId != null) {
    await assertGroupAvailable(db, {
      classId,
      subjectId: subject.id,
      studentId: student.id,
      studentAnnee: student.annee,
      schoolYear,
    })
  }

  const existing = await db.studentSubjectEnrollment.findUnique({
    where: {
      studentId_subjectId_schoolYear: {
        studentId: student.id,
        subjectId: subject.id,
        schoolYear,
      },
    },
  })

  if (existing && isSubjectEnrollmentStatus(existing.status) && existing.status === "SUSPENDED") {
    throw new SubjectRuleError("Cette matière est suspendue. Réactivez-la sans toucher aux autres inscriptions.")
  }

  if (existing && existing.status === "ACTIVE" && (classId == null || classId === existing.classId)) {
    return toResult(existing, false)
  }

  const status: SubjectEnrollmentStatus = "ACTIVE"
  const saved = existing
    ? await db.studentSubjectEnrollment.update({
        where: { id: existing.id },
        data: {
          status,
          feeAmount: existing.status === "ACTIVE" ? existing.feeAmount : feeAmount,
          classId,
          bundleId: input.bundleId ?? existing.bundleId,
          stoppedAt: null,
          suspendedAt: null,
          startedAt: existing.status === "ACTIVE" ? existing.startedAt : new Date(),
        },
      })
    : await db.studentSubjectEnrollment.create({
        data: {
          studentId: student.id,
          subjectId: subject.id,
          schoolYear,
          classId,
          bundleId: input.bundleId ?? null,
          status,
          feeAmount,
        },
      })

  await syncLegacyClassPointer(student.id, db)
  return toResult(saved, !existing)
}

export async function updateSubjectEnrollment(
  enrollmentId: number,
  patch: { status?: SubjectEnrollmentStatus; classId?: number | null },
): Promise<SubjectEnrollmentResult> {
  return centreTransaction(tx => updateEnrollment(enrollmentId, patch, tx))
}

async function updateEnrollment(enrollmentId: number, patch: { status?: SubjectEnrollmentStatus; classId?: number | null }, db: Prisma.TransactionClient): Promise<SubjectEnrollmentResult> {
  const existing = await db.studentSubjectEnrollment.findUnique({
    where: { id: enrollmentId },
    include: { student: { select: { id: true, archivedAt: true, annee: true, filiere: true } } },
  })
  if (!existing) throw new SubjectRuleError("Inscription introuvable.")
  if (!isSubjectEnrollmentStatus(existing.status)) {
    throw new SubjectRuleError("Statut d'inscription inconnu.")
  }

  const nextStatus = patch.status ?? existing.status
  if (!canTransitionSubjectEnrollment(existing.status, nextStatus)) {
    throw new SubjectRuleError("Ce changement de statut n'est pas autorisé.")
  }

  const nextClassId = patch.classId !== undefined ? patch.classId : existing.classId
  const feeAmount = existing.feeAmount
  if (nextStatus === "ACTIVE") {
    if (existing.student.archivedAt) throw new SubjectRuleError("Ce dossier est archivé.")
    if (!existing.student.annee?.trim()) throw new SubjectRuleError("L'année de l'élève n'est pas renseignée.")
    const subject = await db.schoolSubject.findUnique({ where: { id: existing.subjectId } })
    if (!subject || !subject.active || subject.archivedAt) {
      throw new SubjectRuleError("Cette matière n'est pas disponible.")
    }
    if (nextClassId != null) {
      await assertGroupAvailable(db, {
        classId: nextClassId,
        subjectId: existing.subjectId,
        studentId: existing.studentId,
        studentAnnee: existing.student.annee,
        schoolYear: existing.schoolYear,
        ignoreEnrollmentId: existing.id,
      })
    }
  }

  const now = new Date()
  const saved = await db.studentSubjectEnrollment.update({
    where: { id: existing.id },
    data: {
      status: nextStatus,
      classId: nextClassId,
      feeAmount,
      suspendedAt: nextStatus === "SUSPENDED" ? now : null,
      stoppedAt: nextStatus === "STOPPED" ? now : null,
      ...(nextStatus === "ACTIVE" && existing.status !== "ACTIVE" ? { startedAt: now } : {}),
    },
  })
  await syncLegacyClassPointer(existing.studentId, db)
  return toResult(saved, false)
}

export type BundleEnrollResult = {
  enrolled: SubjectEnrollmentResult[]
  skipped: { subjectId: number; subjectName: string; reason: string }[]
}

/** Inscrit chaque matière de l'offre. Un échec sur une matière ne défait pas les autres. */
export async function enrollStudentInBundle(input: {
  studentId: number
  bundleId: number
  classBySubject?: Record<number, number | null>
}): Promise<BundleEnrollResult> {
  const bundle = await prisma.subjectBundle.findUnique({
    where: { id: input.bundleId },
    include: { items: { include: { subject: { select: { id: true, name: true } } } } },
  })
  if (!bundle || !bundle.active) throw new SubjectRuleError("Cette offre combinée n'est pas disponible.")

  const enrolled: SubjectEnrollmentResult[] = []
  const skipped: BundleEnrollResult["skipped"] = []
  for (const item of bundle.items) {
    try {
      const result = await enrollStudentInSubject({
        studentId: input.studentId,
        subjectId: item.subjectId,
        schoolYear: bundle.schoolYear,
        bundleId: bundle.id,
        discountPercent: bundle.discountPercent,
        classId: input.classBySubject?.[item.subjectId] ?? null,
      })
      if (!result.created && result.status === "ACTIVE") {
        skipped.push({
          subjectId: item.subjectId,
          subjectName: item.subject.name,
          reason: "Déjà inscrit à cette matière.",
        })
      } else {
        enrolled.push(result)
      }
    } catch (error) {
      skipped.push({
        subjectId: item.subjectId,
        subjectName: item.subject.name,
        reason: error instanceof SubjectRuleError ? error.message : "Inscription impossible.",
      })
    }
  }
  return { enrolled, skipped }
}

export async function listSubjectStudents(subjectId: number, schoolYear?: string) {
  const year = await resolveSchoolYear(schoolYear)
  const rows = await prisma.studentSubjectEnrollment.findMany({
    where: { subjectId, schoolYear: year },
    orderBy: [{ status: "asc" }, { student: { lastName: "asc" } }],
    include: {
      student: {
        select: { id: true, firstName: true, lastName: true, email: true, annee: true, filiere: true },
      },
      classe: { select: { id: true, name: true } },
    },
  })
  return rows.map((row) => ({
    id: row.id,
    status: row.status,
    feeAmount: row.feeAmount.toString(),
    schoolYear: row.schoolYear,
    classId: row.classId,
    className: row.classe?.name ?? null,
    startedAt: row.startedAt.toISOString(),
    suspendedAt: row.suspendedAt?.toISOString() ?? null,
    stoppedAt: row.stoppedAt?.toISOString() ?? null,
    student: row.student,
  }))
}

async function resolveSchoolYear(value?: string, db: Pick<Prisma.TransactionClient, "appConfig"> = prisma): Promise<string> {
  if (value?.trim()) {
    if (!/^\d{4}-\d{4}$/.test(value.trim())) throw new SubjectRuleError("Période scolaire invalide.")
    const [first, last] = value.trim().split("-").map(Number)
    if (last !== first + 1) throw new SubjectRuleError("La période doit contenir deux années consécutives.")
    return value.trim()
  }
  return getCurrentSchoolYear(db)
}

async function resolveTariff(
  subjectId: number,
  annee: string,
  filiere: string,
  schoolYear: string,
  db: Prisma.TransactionClient = prisma,
): Promise<Prisma.Decimal> {
  const tariffs = await db.schoolSubjectTariff.findMany({
    where: { subjectId, annee, schoolYear, filiere: { in: [filiere, ""] } },
  })
  const exact = tariffs.find((tariff) => tariff.filiere === filiere)
  const fallback = tariffs.find((tariff) => tariff.filiere === "")
  const chosen = exact ?? fallback
  if (!chosen) {
    throw new SubjectRuleError("Aucun tarif n'est défini pour cette matière, cette année et cette période.")
  }
  return chosen.amount
}

function applyDiscount(amount: Prisma.Decimal, discountPercent: number): Prisma.Decimal {
  if (discountPercent <= 0) return amount
  const rate = new Prisma.Decimal(100 - discountPercent).div(100)
  return amount.mul(rate).toDecimalPlaces(2)
}

async function assertGroupAvailable(db: Prisma.TransactionClient, input: {
  classId: number
  subjectId: number
  studentId: number
  studentAnnee: string
  schoolYear: string
  ignoreEnrollmentId?: number
}): Promise<void> {
  const classe = await db.classe.findUnique({
    where: { id: input.classId },
    include: { scheduleSlots: true },
  })
  if (!classe) throw new SubjectRuleError("Groupe introuvable.")
  if (classe.annee && classe.annee !== input.studentAnnee) {
    throw new SubjectRuleError("Ce groupe ne correspond pas à l'année de l'élève.")
  }
  const subject = await db.schoolSubject.findUniqueOrThrow({ where: { id: input.subjectId }, select: { name: true } })
  const candidateSlots = classe.scheduleSlots.filter(slot => matchesEnrollmentSlot({ subjectId: input.subjectId, subject }, classe.subjectId, slot.subject))
  if (classe.subjectId === null ? !candidateSlots.length : classe.subjectId !== input.subjectId) {
    throw new SubjectRuleError("Ce groupe est affecté à une autre matière.")
  }

  if (classe.schoolYear && classe.schoolYear !== input.schoolYear) throw new SubjectRuleError("Ce groupe appartient à une autre période scolaire.")
  const seats = (await db.studentSubjectEnrollment.findMany({ where: { classId: input.classId, schoolYear: input.schoolYear, status: "ACTIVE", studentId: { not: input.studentId } }, distinct: ["studentId"], select: { studentId: true } })).length
    + await db.student.count({ where: { classId: input.classId, id: { not: input.studentId }, subjectEnrollments: { none: {} } } })
  if (seats >= classe.capacity) {
    throw new SubjectRuleError(`Ce groupe est complet (${classe.capacity} places).`)
  }

  const teachers = await db.schoolSubjectTeacher.findMany({
    where: { subjectId: input.subjectId },
    select: { professorId: true },
  })
  if (teachers.length > 0) {
    const allowed = new Set(teachers.map((teacher) => teacher.professorId))
    const outsider = candidateSlots.find(
      (slot) => slot.professorId != null && !allowed.has(slot.professorId),
    )
    if (outsider) {
      throw new SubjectRuleError("Un créneau de ce groupe est tenu par un professeur non affecté à la matière.")
    }
  }

  const otherEnrollments = await db.studentSubjectEnrollment.findMany({
    where: {
      studentId: input.studentId,
      schoolYear: input.schoolYear,
      status: "ACTIVE",
      classId: { not: null },
      ...(input.ignoreEnrollmentId != null ? { id: { not: input.ignoreEnrollmentId } } : {}),
    },
    select: { classId: true, subjectId: true, subject: { select: { name: true } }, classe: { select: { subjectId: true } } },
  })
  const otherClassIds = [...new Set(otherEnrollments.map((row) => row.classId).filter((id): id is number => id != null))]
    
  if (otherClassIds.length === 0) return

  const otherSlots = await db.classScheduleSlot.findMany({
    where: { classId: { in: otherClassIds } },
  })
  for (const slot of candidateSlots) {
    const clash = otherSlots.find(
      (other) =>
        other.id !== slot.id && otherEnrollments.some(e => e.subjectId !== input.subjectId && e.classId === other.classId && matchesEnrollmentSlot(e, e.classe.subjectId, other.subject)) &&
        other.dayOfWeek === slot.dayOfWeek &&
        slot.startTime < other.endTime &&
        slot.endTime > other.startTime,
    )
    if (clash) {
      throw new SubjectRuleError("L'emploi du temps de ce groupe chevauche une autre matière de l'élève.")
    }
  }
}

async function syncLegacyClassPointer(studentId: number, db: Prisma.TransactionClient): Promise<void> {
  await db.student.update({ where: { id: studentId }, data: { classId: null } })
}

function toResult(
  row: { id: number; subjectId: number; studentId: number; status: string; feeAmount: Prisma.Decimal; classId: number | null },
  created: boolean,
): SubjectEnrollmentResult {
  const status: SubjectEnrollmentStatus = isSubjectEnrollmentStatus(row.status) ? row.status : "ACTIVE"
  return {
    enrollmentId: row.id,
    subjectId: row.subjectId,
    studentId: row.studentId,
    status,
    feeAmount: row.feeAmount.toString(),
    classId: row.classId,
    created,
  }
}
