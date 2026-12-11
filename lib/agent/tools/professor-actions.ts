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
} from "../entity-resolution/admin-entity-resolver"
import type { AgentContext, AgentToolDefinition } from "../types"
import { fillRandomGrades } from "../fill-random-grades"
import { rosterForClasses } from "@/lib/subjects/groups"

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
    throw new Error("Vous n’êtes affecté à aucun groupe.")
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

  const roster = await rosterForClasses(classIds)
  const preferredClassId = typeof input.classId === "number" ? input.classId : null

  const pick = (matches: typeof roster) => {
    const inPreferred = preferredClassId != null ? matches.filter((row) => row.classId === preferredClassId) : matches
    const chosen = inPreferred.length > 0 ? inPreferred : matches
    const uniqueStudents = [...new Map(chosen.map((row) => [row.id, row])).values()]
    const distinctClasses = [...new Set(chosen.map((row) => row.classId))]
    if (uniqueStudents.length === 1 && distinctClasses.length > 1) {
      throw new Error("Cet élève est inscrit dans plusieurs de vos groupes. Précisez le groupe.")
    }
    if (uniqueStudents.length > 1) {
      const lines = uniqueStudents.map((row) => `• #${row.id} ${row.firstName} ${row.lastName} <${row.email}>`)
      throw new Error(`Plusieurs élèves correspondent :\n${lines.join("\n")}\nPrécisez l’e-mail ou #id.`)
    }
    const student = chosen[0]
    if (!student) throw new Error("Cet élève n’est pas dans vos groupes.")
    return { id: student.id, firstName: student.firstName, lastName: student.lastName, classId: student.classId }
  }

  if (studentId) {
    const matches = roster.filter((row) => row.id === studentId)
    if (matches.length === 0) throw new Error("Cet élève n’est pas dans vos groupes.")
    return pick(matches)
  }

  if (email) {
    const matches = roster.filter((row) => row.email.toLowerCase() === email.toLowerCase())
    if (matches.length === 0) throw new Error(`Aucun élève avec l’e-mail ${email} dans vos groupes.`)
    return pick(matches)
  }

  if (!nameQ) throw new Error("Indiquez le nom de l’élève (ex. « ajoute absence Omar Laasri »).")

  const needle = nameQ.toLowerCase()
  const matches = roster.filter((row) => {
    const full = `${row.firstName} ${row.lastName}`.toLowerCase()
    return full.includes(needle) || row.email.toLowerCase().includes(needle)
  })
  if (matches.length === 0) {
    throw new Error(`Aucun élève « ${nameQ} » dans vos groupes.`)
  }
  return pick(matches)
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
    throw new Error("Vous n’avez pas de créneau dans le groupe de cet élève.")
  }
  return any
}

export function registerProfessorActionTools(): void {
  const createAbsence: AgentToolDefinition = {
    name: "professor_create_absence",
    description: "Marque un élève de vos groupes absent (nom ou email, date optionnelle).",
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
    description: "Enregistre une note /20 pour un élève de vos groupes.",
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
        if (!any) throw new Error("Vous n’enseignez pas dans le groupe de cet élève.")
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
    description: "Remplit des notes aléatoires (0–20) pour tous les élèves de vos groupes / matières.",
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
        message: `Notes aléatoires enregistrées : ${r.saved} notes pour ${r.students} élève(s), ${r.classes} groupe(s), ${r.modules} matière(s).`,
      }
    },
  }

  for (const t of [createAbsence, recordGrade, fillRandom]) {
    registerTool(t)
  }
}
