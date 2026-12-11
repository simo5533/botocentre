/**
 * Schémas Zod stricts — outils admin agent (alignés sur admin-action-tools).
 */
import { z } from "zod"

const take = z.coerce.number().int().min(1).max(80).optional()

export const createStudentSchema = z
  .object({
    firstName: z.string().trim().min(1).max(80),
    lastName: z.string().trim().min(1).max(80),
    email: z.string().trim().email().max(160),
    /** Optionnel — classe scolaire */
    annee: z.string().trim().min(1).max(80).optional(),
    password: z.string().min(6).max(128).optional(),
    phone: z.string().trim().max(40).optional(),
    classId: z.coerce.number().int().positive().optional(),
    fatherName: z.string().trim().max(120).optional(),
    motherName: z.string().trim().max(120).optional(),
    codeMassar: z.string().trim().max(40).optional(),
  })
  .strict()

export const updateStudentSchema = z
  .object({
    studentId: z.coerce.number().int().positive(),
    firstName: z.string().trim().min(1).max(80).optional(),
    lastName: z.string().trim().min(1).max(80).optional(),
    email: z.string().trim().email().max(160).optional(),
    phone: z.string().trim().max(40).optional(),
    annee: z.string().trim().min(1).max(80).optional(),
    classId: z.coerce.number().int().min(0).optional(),
    password: z.string().min(6).max(128).optional(),
    isLoginBlocked: z.boolean().optional(),
    financialStatus: z.enum(["PAID", "UNPAID"]).optional(),
  })
  .strict()

export const deleteStudentSchema = z
  .object({
    studentId: z.coerce.number().int().positive().optional(),
    email: z.string().trim().email().max(160).optional(),
    firstName: z.string().trim().min(1).max(80).optional(),
    lastName: z.string().trim().min(1).max(80).optional(),
    name: z.string().trim().min(1).max(160).optional(),
    /** Injecté uniquement par /api/agent/confirm — jamais par le LLM. */
    confirm: z.literal(true).optional(),
  })
  .strict()
  .refine((v) => v.studentId != null || v.email != null || v.name != null || (v.firstName != null && v.lastName != null), {
    message: "studentId, email ou nom requis",
  })

export const listStudentsSchema = z
  .object({
    q: z.string().trim().min(1).max(120).optional(),
    take,
  })
  .strict()

export const getStudentSchema = z
  .object({
    studentId: z.coerce.number().int().positive().optional(),
    email: z.string().trim().email().optional(),
    firstName: z.string().trim().min(1).max(80).optional(),
    lastName: z.string().trim().min(1).max(80).optional(),
    name: z.string().trim().min(1).max(160).optional(),
  })
  .strict()
  .refine(
    (v) => v.studentId != null || v.email != null || v.name != null || (v.firstName != null && v.lastName != null),
    { message: "studentId, email ou nom requis" },
  )

export const listUnpaidStudentsSchema = z
  .object({
    yearMonth: z
      .string()
      .regex(/^\d{4}-\d{2}$/)
      .optional(),
    take,
  })
  .strict()

export const recordPaymentSchema = z
  .object({
    invoiceId: z.coerce.number().int().positive().optional(),
    requestKey: z.string().uuid().optional(),
    studentId: z.coerce.number().int().positive().optional(),
    email: z.string().trim().email().max(160).optional(),
    firstName: z.string().trim().min(1).max(80).optional(),
    lastName: z.string().trim().min(1).max(80).optional(),
    name: z.string().trim().min(1).max(160).optional(),
    amount: z.coerce.number().positive().max(1_000_000),
    yearMonth: z
      .string()
      .regex(/^\d{4}-\d{2}$/)
      .optional(),
    note: z.string().trim().max(500).optional(),
    paymentMethod: z.enum(["CASH", "CHEQUE", "TRANSFER", "OTHER"]).optional(),
  })
  .strict()
  .refine(
    (v) => v.studentId != null || v.email != null || v.name != null || (v.firstName != null && v.lastName != null),
    { message: "élève requis (studentId, email ou nom)" },
  )

export const listPendingEnrollmentsSchema = z.object({ take }).strict()

export const approveEnrollmentSchema = z
  .object({
    enrollmentId: z.coerce.number().int().positive(),
    password: z.string().min(6).max(128),
    classId: z.coerce.number().int().positive().optional(),
  })
  .strict()

export const rejectEnrollmentSchema = z
  .object({
    enrollmentId: z.coerce.number().int().positive(),
    rejectionReason: z.string().trim().min(2).max(500),
  })
  .strict()

export const listClassesSchema = z
  .object({
    annee: z.string().trim().max(80).optional(),
    filiere: z.enum(["Primaire", "Collège", "Lycée"]).optional(),
  })
  .strict()

export const createClassSchema = z
  .object({
    subjectId: z.coerce.number().int().positive().optional(),
    annee: z.string().trim().max(80).optional(),
    filiere: z.enum(["Primaire", "Collège", "Lycée"]).optional(),
    capacity: z.coerce.number().int().min(1).max(200).optional(),
    name: z.string().trim().min(1).max(120).optional(),
  })
  .strict()

export const updateClassSchema = z
  .object({
    classId: z.coerce.number().int().positive(),
    name: z.string().trim().min(1).max(120).optional(),
    filiere: z.enum(["Primaire", "Collège", "Lycée"]).optional(),
    annee: z.string().trim().max(80).optional(),
    capacity: z.coerce.number().int().min(1).max(200).optional(),
  })
  .strict()

export const deleteClassSchema = z
  .object({
    classId: z.coerce.number().int().positive(),
    confirm: z.literal(true).optional(),
  })
  .strict()

export const createAbsenceSchema = z
  .object({
    studentId: z.coerce.number().int().positive().optional(),
    email: z.string().trim().email().max(160).optional(),
    firstName: z.string().trim().min(1).max(80).optional(),
    lastName: z.string().trim().min(1).max(80).optional(),
    name: z.string().trim().min(1).max(160).optional(),
    date: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/, "Date YYYY-MM-DD")
      .optional(),
    slotId: z.coerce.number().int().positive().optional(),
    classId: z.coerce.number().int().positive().optional(),
    justified: z.boolean().optional(),
  })
  .strict()
  .refine((v) => v.studentId != null || v.email != null || v.name != null || (v.firstName != null && v.lastName != null), {
    message: "studentId, email ou nom requis",
  })

export const listAbsencesSchema = z
  .object({
    studentId: z.coerce.number().int().positive().optional(),
    take,
  })
  .strict()

export const justifyAbsenceSchema = z
  .object({
    absenceId: z.coerce.number().int().positive(),
    justified: z.boolean(),
  })
  .strict()

export const listAttestationsSchema = z
  .object({
    status: z.enum(["EN_COURS", "TERMINEE", "ANNULEE"]).optional(),
    take,
  })
  .strict()

export const updateAttestationStatusSchema = z
  .object({
    attestationId: z.coerce.number().int().positive(),
    status: z.enum(["EN_COURS", "TERMINEE", "ANNULEE"]),
  })
  .strict()

export const listCalendarEventsSchema = z.object({ take }).strict()

export const createCalendarEventSchema = z
  .object({
    title: z.string().trim().min(1).max(200),
    date: z.string().trim().min(1).max(120),
    type: z.enum(["event", "exam", "inscription", "holiday", "semester", "excursion"]),
    category: z.string().trim().min(1).max(80),
    description: z.string().trim().max(2000).optional(),
  })
  .strict()

export const updateCalendarEventSchema = z
  .object({
    eventId: z.coerce.number().int().positive(),
    title: z.string().trim().min(1).max(200).optional(),
    date: z.string().trim().min(1).max(120).optional(),
    type: z.enum(["event", "exam", "inscription", "holiday", "semester", "excursion"]).optional(),
    category: z.string().trim().min(1).max(80).optional(),
    description: z.string().trim().max(2000).optional(),
  })
  .strict()

export const deleteCalendarEventSchema = z
  .object({
    eventId: z.coerce.number().int().positive(),
    confirm: z.literal(true).optional(),
  })
  .strict()

export const deleteAbsenceSchema = z
  .object({
    absenceId: z.coerce.number().int().positive(),
    confirm: z.literal(true).optional(),
  })
  .strict()

export const deletePaymentSchema = z
  .object({
    paymentId: z.coerce.number().int().positive(),
    confirm: z.literal(true).optional(),
  })
  .strict()

export const createPersonnelSchema = z
  .object({
    firstName: z.string().trim().min(1).max(80),
    lastName: z.string().trim().min(1).max(80),
    email: z.string().trim().email().max(160),
    role: z.enum(["SCOLARITE", "PROFESSEUR", "DRIVER"]).optional(),
    password: z.string().min(6).max(128).optional(),
    phone: z.string().trim().max(40).optional(),
  })
  .strict()

export const updatePersonnelSchema = z
  .object({
    personnelId: z.coerce.number().int().positive(),
    firstName: z.string().trim().min(1).max(80).optional(),
    lastName: z.string().trim().min(1).max(80).optional(),
    email: z.string().trim().email().max(160).optional(),
    phone: z.string().trim().max(40).optional(),
    role: z.enum(["SCOLARITE", "PROFESSEUR", "DRIVER"]).optional(),
    isActive: z.boolean().optional(),
    password: z.string().min(6).max(128).optional(),
  })
  .strict()

export const deletePersonnelSchema = z
  .object({
    personnelId: z.coerce.number().int().positive(),
    confirm: z.literal(true).optional(),
  })
  .strict()

export const listPersonnelSchema = z
  .object({
    role: z.enum(["SUPER_ADMIN", "SCOLARITE", "PROFESSEUR", "DRIVER"]).optional(),
    take,
  })
  .strict()

export const enrollStudentSubjectSchema = z
  .object({
    studentId: z.coerce.number().int().positive(),
    subjectId: z.coerce.number().int().positive(),
    classId: z.coerce.number().int().positive().optional(),
    schoolYear: z.string().trim().regex(/^\d{4}-\d{4}$/).optional(),
  })
  .strict()

export const getAdminStatsSummarySchema = z.object({}).strict()

export const explainAdminFeatureSchema = z
  .object({
    feature: z.string().trim().min(1).max(60),
    question: z.string().trim().max(500).optional(),
  })
  .strict()

export const emptyGuideSchema = z.object({}).strict()
