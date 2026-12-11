import { generateCentreSchedule } from "@/lib/centre/scheduling"
import { CentreRuleError } from "@/lib/centre/billing"
/**
 * Génération automatique de l'emploi du temps (partagée API + Agent IA).
 */
import { prisma } from "@/database/db"
import { notifyAllAdmins } from "@/lib/notifications/admin-notifications"
import { notifyStudents } from "@/lib/notifications/student-parent-notifications"
import { TOUTES_ANNEES, getNiveauForAnnee } from "@/lib/school-levels"
import { normalizeProfessorModulesDetail } from "@/lib/professor-modules"
import {
  SCHEDULE_TIME_OPTIONS,
  timeOverlap,
  overlapsLunchBreak,
} from "@/lib/schedule-config"
import {
  classHeadcountForRoom,
  pickRoomForClassHeadcount,
  type ScheduleRoom,
} from "@/lib/schedule-room"

const TIME_OPTIONS = [...SCHEDULE_TIME_OPTIONS] as string[]

export type GeneratedScheduleSlot = {
  id: number
  classId: number
  dayOfWeek: number
  startTime: string
  endTime: string
  subject: string
  room: string | null
  professorId: number | null
  professorDisplayName: string
}

export type AutoGenerateScheduleSuccess = {
  ok: true
  classId: number
  className: string
  annee: string | null
  created: number
  slots: GeneratedScheduleSlot[]
}

export type AutoGenerateScheduleFailure = {
  ok: false
  error: string
  status: number
}

export type AutoGenerateScheduleResult = AutoGenerateScheduleSuccess | AutoGenerateScheduleFailure

export function isAutoGenerateScheduleFailure(
  result: AutoGenerateScheduleResult,
): result is AutoGenerateScheduleFailure {
  return result.ok === false
}

function isAnneeValide(annee: string | null): boolean {
  if (!annee) return false
  return TOUTES_ANNEES.includes(annee)
}

function moduleKey(name: string): string {
  return name.trim().toLowerCase()
}

function getProfIdsForModule(
  moduleName: string,
  profByModule: Record<string, number[]>,
): number[] {
  const key = moduleKey(moduleName)
  const exact = profByModule[key]
  if (exact?.length) return exact
  const ids = new Set<number>()
  for (const [k, profIds] of Object.entries(profByModule)) {
    if (key.includes(k) || k.includes(key)) profIds.forEach((id) => ids.add(id))
  }
  return Array.from(ids)
}

function shuffle<T>(arr: T[]): T[] {
  const out = [...arr]
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[out[i], out[j]] = [out[j]!, out[i]!]
  }
  return out
}

export async function autoGenerateClassSchedule(
  classId: number,
  options?: { adminId?: number; notify?: boolean },
): Promise<AutoGenerateScheduleResult> {
  const classe = await prisma.classe.findUnique({
    where: { id: classId },
    include: { _count: { select: { students: true } } },
  })
  if (!classe) return { ok: false, error: "Groupe introuvable", status: 404 }

  if (classe.subjectId) {
    try {
      await generateCentreSchedule(classId)
      const slots = await prisma.classScheduleSlot.findMany({ where: { classId }, include: { professor: true }, orderBy: [{ dayOfWeek: "asc" }, { startTime: "asc" }] })
      return { ok: true, slots: slots.map(s => ({ ...s, professorDisplayName: s.professor ? [s.professor.firstName, s.professor.lastName].filter(Boolean).join(" ") || s.professor.email : "Non assigné" })), annee: classe.annee, classId, className: classe.name, created: slots.length }
    } catch (error) {
      if (error instanceof CentreRuleError) return { ok: false, error: error.message, status: 400 }
      throw error
    }
  }
  const classHeadcount = classHeadcountForRoom(classe._count.students, classe.capacity)

  if (!isAnneeValide(classe.annee)) {
    return {
      ok: false,
      error:
        "Cette classe n'a pas de niveau défini. Définissez l'année (ex. 2ème année collège) puis réessayez.",
      status: 400,
    }
  }
  const anneeClasse = classe.annee!

  await prisma.classScheduleSlot.deleteMany({ where: { classId } })

  const [modulesRows, professors, existingSlots, rooms] = await Promise.all([
    prisma.moduleParAnnee.findMany({
      where: { annee: anneeClasse },
      orderBy: { moduleName: "asc" },
      select: { moduleName: true, heures: true, dureeSeanceHeures: true },
    }),
    prisma.admin.findMany({
      where: { role: "PROFESSEUR" },
      select: { id: true, modules: true, modulesDetail: true, department: true },
    }),
    prisma.classScheduleSlot.findMany({
      select: { classId: true, professorId: true, dayOfWeek: true, startTime: true, endTime: true, room: true },
    }),
    prisma.room.findMany({
      orderBy: [{ zone: "asc" }, { name: "asc" }],
      select: { name: true, zone: true, capacity: true },
    }),
  ])

  const scheduleRooms: ScheduleRoom[] = rooms.map((r) => ({
    name: r.name,
    zone: r.zone,
    capacity: r.capacity,
  }))
  const modulesWithHeuresFromAnnee = modulesRows.map((r) => ({
    moduleName: r.moduleName,
    heures: r.heures ?? 1,
    dureeSeanceHeures: Math.max(1, Math.min(4, r.dureeSeanceHeures ?? 1)),
  }))
  const niveauClasse = getNiveauForAnnee(anneeClasse)
  const profByModule: Record<string, number[]> = {}
  for (const p of professors) {
    const entries = normalizeProfessorModulesDetail(p.modulesDetail, p.modules, p.department)
    for (const { moduleName, niveaux } of entries) {
      if (niveauClasse && !niveaux.includes(niveauClasse)) continue
      const key = moduleKey(moduleName)
      if (!profByModule[key]) profByModule[key] = []
      profByModule[key].push(p.id)
    }
  }

  const modulesWithHeures = modulesWithHeuresFromAnnee
  if (modulesWithHeures.length === 0) {
    return {
      ok: false,
      error:
        "Aucun module pour ce niveau. Enregistrez les modules dans « Modules par année », puis réessayez.",
      status: 400,
    }
  }

  const isRoomBusy = (day: number, start: string, end: string, excludeRoom: string | null) =>
    existingSlots.some(
      (s) =>
        s.dayOfWeek === day &&
        s.room &&
        s.room !== excludeRoom &&
        timeOverlap(s.startTime, s.endTime, start, end),
    )
  const isProfBusy = (profId: number | null, day: number, start: string, end: string) => {
    if (!profId) return false
    return existingSlots.some(
      (s) =>
        s.professorId === profId &&
        s.dayOfWeek === day &&
        timeOverlap(s.startTime, s.endTime, start, end),
    )
  }
  const isClassSlot = (day: number, start: string, end: string) =>
    existingSlots
      .filter((s) => s.classId === classId)
      .some((s) => s.dayOfWeek === day && timeOverlap(s.startTime, s.endTime, start, end))

  const created: Array<{
    subject: string
    dayOfWeek: number
    startTime: string
    endTime: string
    room: string | null
    professorId: number | null
  }> = []

  type ModuleToPlace = { moduleName: string; toPlace: number; profIds: number[]; slotDurationSteps: number }
  const queue: ModuleToPlace[] = modulesWithHeures.map(({ moduleName, heures, dureeSeanceHeures }) => ({
    moduleName,
    toPlace: Math.max(1, Math.min(heures ?? 1, 20)),
    profIds: getProfIdsForModule(moduleName, profByModule),
    slotDurationSteps: Math.max(1, Math.min(4, dureeSeanceHeures ?? 1)),
  }))

  const timeDayPairs: { i: number; day: number }[] = []
  for (let i = 0; i <= TIME_OPTIONS.length - 2; i++) {
    for (let day = 0; day <= 5; day++) timeDayPairs.push({ i, day })
  }

  const tryPlaceSlot = async (
    moduleName: string,
    profIds: number[],
    slotDurationSteps: number,
  ): Promise<boolean> => {
    if (slotDurationSteps < 1 || slotDurationSteps > 4) return false
    const maxI = TIME_OPTIONS.length - 1 - slotDurationSteps
    const shuffled = shuffle(timeDayPairs)
    for (const { i, day } of shuffled) {
      if (i > maxI) continue
      const startTime = TIME_OPTIONS[i]!
      const endTime = TIME_OPTIONS[i + slotDurationSteps]!
      if (overlapsLunchBreak(startTime, endTime)) continue
      if (isClassSlot(day, startTime, endTime)) continue
      let profId: number | null = null
      if (profIds.length > 0) {
        for (const pid of shuffle(profIds)) {
          if (!isProfBusy(pid, day, startTime, endTime)) {
            profId = pid
            break
          }
        }
      }
      if (profId !== null && isProfBusy(profId, day, startTime, endTime)) continue
      const roomAssigned = pickRoomForClassHeadcount(
        scheduleRooms,
        classHeadcount,
        (display) => isRoomBusy(day, startTime, endTime, display),
      )
      await prisma.classScheduleSlot.create({
        data: {
          classId,
          dayOfWeek: day,
          startTime,
          endTime,
          subject: moduleName,
          room: roomAssigned,
          professorId: profId,
        },
      })
      existingSlots.push({
        classId,
        professorId: profId,
        dayOfWeek: day,
        startTime,
        endTime,
        room: roomAssigned,
      })
      created.push({
        subject: moduleName,
        dayOfWeek: day,
        startTime,
        endTime,
        room: roomAssigned,
        professorId: profId,
      })
      return true
    }
    return false
  }

  let anyPlaced = true
  while (anyPlaced) {
    anyPlaced = false
    for (const m of queue) {
      if (m.toPlace <= 0) continue
      const placed = await tryPlaceSlot(m.moduleName, m.profIds, m.slotDurationSteps)
      if (placed) {
        m.toPlace--
        anyPlaced = true
      }
    }
  }

  const slotsRaw = await prisma.classScheduleSlot.findMany({
    where: { classId },
    orderBy: [{ dayOfWeek: "asc" }, { startTime: "asc" }],
    include: {
      professor: { select: { id: true, firstName: true, lastName: true, email: true } },
    },
  })
  const slots: GeneratedScheduleSlot[] = slotsRaw.map((s) => ({
    id: s.id,
    classId: s.classId,
    dayOfWeek: s.dayOfWeek,
    startTime: s.startTime,
    endTime: s.endTime,
    subject: s.subject,
    room: s.room,
    professorId: s.professorId,
    professorDisplayName: s.professor
      ? [s.professor.firstName, s.professor.lastName].filter(Boolean).join(" ").trim() ||
        s.professor.email ||
        "Professeur"
      : "Non assigné",
  }))

  if (options?.notify !== false) {
    await notifyAllAdmins({
      type: "emploi",
      title: "Emploi du temps généré",
      message: `Groupe ${classe.name} : ${created.length} créneau(x) créé(s).`,
      linkUrl: `/admin/classes?classId=${classId}`,
      entityType: "Classe",
      entityId: classId,
      excludeAdminId: options?.adminId,
    })
    const classStudents = await prisma.student.findMany({
      where: { classId },
      select: { id: true },
    })
    const studentIds = classStudents.map((s) => s.id)
    if (studentIds.length > 0) {
      await notifyStudents(studentIds, {
        type: "emploi",
        title: "Emploi du temps mis à jour",
        message: `L'emploi du temps de votre groupe (${classe.name}) a été mis à jour.`,
        linkUrl: "/dashboard",
        entityType: "Classe",
        entityId: classId,
      })
    }
  }

  return {
    ok: true,
    classId,
    className: classe.name,
    annee: classe.annee,
    created: created.length,
    slots,
  }
}
