import { z } from "zod"
import { prisma } from "@/database/db"
import { AGENT_PERMISSIONS } from "../permission-engine"
import { registerTool } from "../tool-registry"
import type { AgentToolDefinition } from "../types"

const emptySchema = z.object({})

/** Convertit JS getDay() (0=dimanche) → schéma BotoSchool (0=lundi … 5=samedi). */
function jsToSchoolDay(jsDay: number): number {
  // dimanche → 6 (hors emploi), samedi → 5
  return jsDay === 0 ? 6 : jsDay - 1
}

export function registerProfessorReadTools(): void {
  const schedule: AgentToolDefinition = {
    name: "professor_get_today_schedule",
    description: "Emploi du temps du professeur pour aujourd’hui.",
    allowedRoles: ["PROFESSOR"],
    requiredPermissions: [AGENT_PERMISSIONS.PROF_SCHEDULE],
    riskLevel: 1,
    inputSchema: emptySchema,
    async execute(_input, context) {
      const now = new Date()
      const slots = await prisma.classScheduleSlot.findMany({
        where: { professorId: context.userId, dayOfWeek: jsToSchoolDay(now.getDay()) },
        orderBy: { startTime: "asc" },
        include: {
          classe: { select: { id: true, name: true } },
        },
      })
      return {
        dayOfWeek: jsToSchoolDay(now.getDay()),
        date: now.toISOString().slice(0, 10),
        slots: slots.map((s) => ({
          id: s.id,
          classId: s.classe.id,
          className: s.classe.name,
          module: s.subject,
          startTime: s.startTime,
          endTime: s.endTime,
          room: s.room,
        })),
      }
    },
  }

  const classes: AgentToolDefinition = {
    name: "professor_list_own_classes",
    description: "Classes auxquelles le professeur est affecté (via créneaux).",
    allowedRoles: ["PROFESSOR"],
    requiredPermissions: [AGENT_PERMISSIONS.PROF_CLASSES],
    riskLevel: 1,
    inputSchema: emptySchema,
    async execute(_input, context) {
      const slots = await prisma.classScheduleSlot.findMany({
        where: { professorId: context.userId },
        select: {
          classe: { select: { id: true, name: true, annee: true, filiere: true } },
          subject: true,
        },
      })
      const map = new Map<
        number,
        { id: number; name: string; annee: string | null; filiere: string | null; modules: Set<string> }
      >()
      for (const s of slots) {
        const c = s.classe
        const cur = map.get(c.id) ?? {
          id: c.id,
          name: c.name,
          annee: c.annee,
          filiere: c.filiere,
          modules: new Set<string>(),
        }
        if (s.subject) cur.modules.add(s.subject)
        map.set(c.id, cur)
      }
      return {
        count: map.size,
        classes: [...map.values()].map((c) => ({
          id: c.id,
          name: c.name,
          annee: c.annee,
          filiere: c.filiere,
          modules: [...c.modules],
        })),
      }
    },
  }

  const students: AgentToolDefinition = {
    name: "professor_get_own_class_students",
    description: "Élèves d’une classe enseignée par le professeur (vérifie l’affectation).",
    allowedRoles: ["PROFESSOR"],
    requiredPermissions: [AGENT_PERMISSIONS.PROF_CLASSES],
    riskLevel: 1,
    inputSchema: z.object({ classId: z.number().int().positive().optional() }),
    async execute(input, context) {
      const classId = (input as { classId?: number }).classId
      const slotWhere = classId
        ? { professorId: context.userId, classId }
        : { professorId: context.userId }
      const taught = await prisma.classScheduleSlot.findMany({
        where: slotWhere,
        select: { classId: true, classe: { select: { name: true } } },
      })
      const classIds = [...new Set(taught.map((s) => s.classId))]
      if (classIds.length === 0) {
        throw new Error(
          classId
            ? "Classe non autorisée : vous n’êtes pas affecté à cette classe."
            : "Vous n’êtes affecté à aucune classe.",
        )
      }
      const nameByClass = new Map(taught.map((s) => [s.classId, s.classe.name]))
      const rows = await prisma.student.findMany({
        where: { classId: { in: classIds } },
        orderBy: [{ lastName: "asc" }, { firstName: "asc" }],
        select: { id: true, firstName: true, lastName: true, email: true, classId: true },
      })
      return {
        classId: classId ?? null,
        count: rows.length,
        students: rows.map((s) => ({
          id: s.id,
          name: `${s.firstName} ${s.lastName}`.trim(),
          email: s.email,
          className: s.classId ? nameByClass.get(s.classId) ?? null : null,
        })),
      }
    },
  }

  const absences: AgentToolDefinition = {
    name: "professor_list_own_class_absences",
    description: "Absences récentes des classes du professeur.",
    allowedRoles: ["PROFESSOR"],
    requiredPermissions: [AGENT_PERMISSIONS.PROF_ABSENCES_READ],
    riskLevel: 1,
    inputSchema: z.object({ take: z.number().int().min(1).max(50).optional() }),
    async execute(input, context) {
      const slotIds = await prisma.classScheduleSlot.findMany({
        where: { professorId: context.userId },
        select: { id: true, classId: true, classe: { select: { name: true } } },
      })
      const ids = slotIds.map((s) => s.id)
      if (ids.length === 0) return { count: 0, absences: [] }
      const classNameBySlot = new Map(slotIds.map((s) => [s.id, s.classe.name]))
      const take = (input as { take?: number }).take ?? 20
      const rows = await prisma.classAbsence.findMany({
        where: { classScheduleSlotId: { in: ids } },
        orderBy: { createdAt: "desc" },
        take,
        include: {
          student: { select: { firstName: true, lastName: true } },
        },
      })
      return {
        count: rows.length,
        absences: rows.map((a) => ({
          id: a.id,
          date: a.date,
          studentName: `${a.student.firstName} ${a.student.lastName}`.trim(),
          className: classNameBySlot.get(a.classScheduleSlotId) ?? null,
          justified: a.justified,
        })),
      }
    },
  }

  for (const t of [schedule, classes, students, absences]) {
    registerTool(t)
  }
}
