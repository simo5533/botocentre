/**
 * Outils d’écriture professeur — absences et notes, uniquement sur ses classes.
 */
import { z } from "zod"
import { prisma } from "@/database/db"
import { agentConfig } from "../config"
import { AGENT_PERMISSIONS } from "../permission-engine"
import { registerTool } from "../tool-registry"
import {
  extractEmail,
  extractStudentNameQuery,
  studentLookupWhere,
} from "../entity-resolution/admin-entity-resolver"
import type { AgentContext, AgentToolDefinition } from "../types"
import { fillRandomGrades } from "../fill-random-grades"

function monday0FromDate(dateStr: string): number {
  const js = new Date(`${dateStr}T12:00:00`).getDay()
  return js === 0 ? 6 : js - 1
}

function todayISO(): string {
  return new Date().toLocaleDateString("en-CA", { timeZone: "Africa/Casablanca" })
}

async function professorClassIds(professorId: number): Promise<number[]> {
  const slots = await prisma.classScheduleSlot.findMany({
    where: { professorId },
    select: { classId: true },
    distinct: ["classId"],
  })
  return slots.map((s) => s.classId)
}

async function resolveStudentInOwnClasses(
  professorId: number,
  input: Record<string, unknown>,
): Promise<{ id: number; firstName: string; lastName: string; classId: number } > {
  const classIds = await professorClassIds(professorId)
  if (classIds.length === 0) {
    throw new Error("Vous n’êtes affecté à aucune classe.")
  }

  const studentId =
    typeof input.studentId === "number"
      ? input.studentId
      : typeof input.studentId === "string" && /^\d+$/.test(input.studentId)
        ? Number(input.studentId)
        : null
  const email = typeof input.email === "string" ? extractEmail(input.email) : extractEmail(String(input.name ?? ""))
  const nameQ =
    extractStudentNameQuery(typeof input.name === "string" ? input.name : null) ||
    [input.firstName, input.lastName].filter((x) => typeof x === "string").join(" ").trim() ||
    null

  const whereBase = { classId: { in: classIds } }

  if (studentId) {
    const s = await prisma.student.findFirst({
      where: { id: studentId, ...whereBase },
      select: { id: true, firstName: true, lastName: true, classId: true },
    })
    if (!s?.classId) throw new Error("Cet élève n’est pas dans vos classes.")
    return { ...s, classId: s.classId }
  }

  if (email) {
    const s = await prisma.student.findFirst({
      where: { email: { equals: email, mode: "insensitive" }, ...whereBase },
      select: { id: true, firstName: true, lastName: true, classId: true },
    })
    if (!s?.classId) throw new Error(`Aucun élève avec l’e-mail ${email} dans vos classes.`)
    return { ...s, classId: s.classId }
  }

  if (!nameQ) throw new Error("Indiquez le nom de l’élève (ex. « ajoute absence Omar Laasri »).")

  const candidates = await prisma.student.findMany({
    where: { AND: [whereBase, studentLookupWhere(nameQ)] },
    take: 8,
    select: { id: true, firstName: true, lastName: true, classId: true, email: true },
  })
  if (candidates.length === 0) {
    throw new Error(`Aucun élève « ${nameQ} » dans vos classes.`)
  }
  if (candidates.length > 1) {
    const lines = candidates.map((c) => `• #${c.id} ${c.firstName} ${c.lastName} <${c.email}>`)
    throw new Error(`Plusieurs élèves correspondent :\n${lines.join("\n")}\nPrécisez l’e-mail ou #id.`)
  }
  const s = candidates[0]!
  if (!s.classId) throw new Error("Cet élève n’a pas de classe.")
  return { id: s.id, firstName: s.firstName, lastName: s.lastName, classId: s.classId }
}

async function resolveOwnSlot(professorId: number, classId: number, date: string) {
  const dayOfWeek = monday0FromDate(date)
  const forDay = await prisma.classScheduleSlot.findFirst({
    where: { professorId, classId, dayOfWeek },
    orderBy: { startTime: "asc" },
    select: { id: true, subject: true, classId: true, classe: { select: { name: true } } },
  })
  if (forDay) return forDay
  const any = await prisma.classScheduleSlot.findFirst({
    where: { professorId, classId },
    orderBy: [{ dayOfWeek: "asc" }, { startTime: "asc" }],
    select: { id: true, subject: true, classId: true, classe: { select: { name: true } } },
  })
  if (!any) {
    throw new Error("Vous n’avez pas de créneau dans la classe de cet élève.")
  }
  return any
}

export function registerProfessorActionTools(): void {
  const createAbsence: AgentToolDefinition = {
    name: "professor_create_absence",
    description: "Marque un élève de vos classes absent (nom ou email, date optionnelle).",
    allowedRoles: ["PROFESSOR"],
    requiredPermissions: [AGENT_PERMISSIONS.PROF_ABSENCES_WRITE],
    riskLevel: 2,
    inputSchema: z
      .object({
        studentId: z.coerce.number().int().positive().optional(),
        email: z.string().email().optional(),
        firstName: z.string().trim().min(1).max(80).optional(),
        lastName: z.string().trim().min(1).max(80).optional(),
        name: z.string().trim().min(1).max(160).optional(),
        date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
      })
      .strict(),
    async execute(input, context: AgentContext) {
      if (!agentConfig.flags.professorAbsenceWrite) {
        throw new Error("Saisie d’absence professeur désactivée.")
      }
      const args = input as Record<string, unknown>
      const student = await resolveStudentInOwnClasses(context.userId, args)
      const date =
        typeof args.date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(args.date) ? args.date : todayISO()
      const slot = await resolveOwnSlot(context.userId, student.classId, date)
      const absence = await prisma.classAbsence.upsert({
        where: {
          classScheduleSlotId_studentId_date: {
            classScheduleSlotId: slot.id,
            studentId: student.id,
            date,
          },
        },
        create: { classScheduleSlotId: slot.id, studentId: student.id, date },
        update: {},
        select: { id: true, date: true },
      })
      const studentName = `${student.firstName} ${student.lastName}`.trim()
      return {
        absence,
        studentName,
        className: slot.classe.name,
        subject: slot.subject,
        message: `Absence enregistrée pour ${studentName} le ${date} (${slot.subject}, ${slot.classe.name}).`,
      }
    },
  }

  const recordGrade: AgentToolDefinition = {
    name: "professor_record_grade",
    description: "Enregistre une note /20 pour un élève de vos classes.",
    allowedRoles: ["PROFESSOR"],
    requiredPermissions: [AGENT_PERMISSIONS.PROF_GRADES_WRITE],
    riskLevel: 2,
    inputSchema: z
      .object({
        studentId: z.coerce.number().int().positive().optional(),
        email: z.string().email().optional(),
        firstName: z.string().trim().min(1).max(80).optional(),
        lastName: z.string().trim().min(1).max(80).optional(),
        name: z.string().trim().min(1).max(160).optional(),
        value: z.coerce.number().min(0).max(20),
        moduleName: z.string().trim().min(1).max(120).optional(),
        semester: z.coerce.number().int().min(1).max(2).optional(),
        gradeIndex: z.coerce.number().int().min(1).max(10).optional(),
      })
      .strict(),
    async execute(input, context: AgentContext) {
      if (!agentConfig.flags.professorGradeDraft) {
        throw new Error("Saisie de notes professeur désactivée.")
      }
      const args = input as Record<string, unknown>
      const value = typeof args.value === "number" ? args.value : Number(args.value)
      if (!Number.isFinite(value) || value < 0 || value > 20) {
        throw new Error("Note invalide (0 à 20).")
      }
      const student = await resolveStudentInOwnClasses(context.userId, args)
      const semester = typeof args.semester === "number" ? args.semester : 1
      const gradeIndex = typeof args.gradeIndex === "number" ? args.gradeIndex : 1
      let moduleName = typeof args.moduleName === "string" ? args.moduleName.trim() : ""
      if (!moduleName) {
        const slot = await prisma.classScheduleSlot.findFirst({
          where: { professorId: context.userId, classId: student.classId },
          orderBy: { startTime: "asc" },
          select: { subject: true },
        })
        moduleName = slot?.subject?.trim() || ""
      }
      if (!moduleName) throw new Error("Indiquez la matière (ex. « note Omar 15 maths »).")

      const taught = await prisma.classScheduleSlot.findFirst({
        where: { professorId: context.userId, classId: student.classId, subject: moduleName },
        select: { id: true },
      })
      if (!taught) {
        const any = await prisma.classScheduleSlot.findFirst({
          where: { professorId: context.userId, classId: student.classId },
          select: { subject: true },
        })
        if (!any) throw new Error("Vous n’enseignez pas dans la classe de cet élève.")
        moduleName = any.subject
      }

      const grade = await prisma.studentGrade.upsert({
        where: {
          studentId_professorId_moduleName_semester_gradeIndex: {
            studentId: student.id,
            professorId: context.userId,
            moduleName,
            semester,
            gradeIndex,
          },
        },
        create: {
          studentId: student.id,
          professorId: context.userId,
          moduleName,
          semester,
          gradeIndex,
          value,
        },
        update: { value },
        select: { id: true, value: true, moduleName: true, semester: true, gradeIndex: true },
      })
      const studentName = `${student.firstName} ${student.lastName}`.trim()
      return {
        grade,
        studentName,
        message: `Note ${value}/20 enregistrée pour ${studentName} (${moduleName}, S${semester}).`,
      }
    },
  }

  const fillRandom: AgentToolDefinition = {
    name: "professor_fill_random_grades",
    description: "Remplit des notes aléatoires (0–20) pour tous les élèves de vos classes / matières.",
    allowedRoles: ["PROFESSOR"],
    requiredPermissions: [AGENT_PERMISSIONS.PROF_GRADES_WRITE],
    riskLevel: 2,
    inputSchema: z.object({}).strict(),
    async execute(_input, context: AgentContext) {
      if (!agentConfig.flags.professorGradeDraft) {
        throw new Error("Saisie de notes professeur désactivée.")
      }
      const r = await fillRandomGrades({ professorId: context.userId })
      return {
        ...r,
        message: `Notes aléatoires enregistrées : ${r.saved} notes pour ${r.students} élève(s), ${r.classes} classe(s), ${r.modules} matière(s).`,
      }
    },
  }

  for (const t of [createAbsence, recordGrade, fillRandom]) {
    registerTool(t)
  }
}
