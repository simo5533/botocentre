/**
 * Génération automatique de l'emploi du temps pour une classe
 * POST: Remplace l'emploi du temps de la classe puis génère des créneaux (heures respectées par module).
 * Modules : uniquement ceux enregistrés dans « Modules par année » pour le niveau de la classe.
 * Contraintes : pause 12:30–13:30 (aucun cours), fin de journée au plus tard à 16:00.
 * Créneaux et salles sont tirés aléatoirement. Un même professeur ne peut pas avoir deux séances au même créneau.
 */

import { type NextRequest } from "next/server"
import { requireAdmin } from "@/lib/admin-auth"
import { prisma } from "@/database/db"
import { successResponse, errorResponse } from "@/lib/api-response"
import { logger } from "@/lib/logger"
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

/** Vérifie que l'année est une classe valide (Primaire / Collège / Lycée) pour les modules. */
function isAnneeValide(annee: string | null): boolean {
  if (!annee) return false
  return TOUTES_ANNEES.includes(annee)
}

/** Clé normalisée pour associer modules (Modules par année) et professeurs (Personnel) */
function moduleKey(name: string): string {
  return name.trim().toLowerCase()
}

function getProfIdsForModule(
  moduleName: string,
  profByModule: Record<string, number[]>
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
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]]
  }
  return out
}

export async function POST(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const payload = await requireAdmin()
    const { id: idParam } = await params
    const classId = parseInt(idParam, 10)
    if (isNaN(classId)) return errorResponse("ID classe invalide", 400)

    const classe = await prisma.classe.findUnique({
      where: { id: classId },
      include: { _count: { select: { students: true } } },
    })
    if (!classe) return errorResponse("Classe introuvable", 404)

    const classHeadcount = classHeadcountForRoom(classe._count.students, classe.capacity)

    if (!isAnneeValide(classe.annee)) {
      return errorResponse(
        "Cette classe n'a pas de niveau/classe défini. Définissez la classe (ex. CP, 6ème, 2nde) dans le menu au-dessus puis réessayez.",
        400
      )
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

    /** Uniquement les modules enregistrés dans « Modules par année » pour ce niveau (pas les modules saisis chez les profs seuls). */
    const modulesWithHeures = modulesWithHeuresFromAnnee
    if (modulesWithHeures.length === 0) {
      return errorResponse(
        "Aucun module pour ce niveau. Cochez et enregistrez les modules dans « Modules par année », puis réessayez.",
        400
      )
    }

    const isRoomBusy = (day: number, start: string, end: string, excludeRoom: string | null) => {
      return existingSlots.some(
        (s) =>
          s.dayOfWeek === day &&
          s.room &&
          s.room !== excludeRoom &&
          timeOverlap(s.startTime, s.endTime, start, end)
      )
    }
    const isProfBusy = (profId: number | null, day: number, start: string, end: string) => {
      if (!profId) return false
      return existingSlots.some(
        (s) =>
          s.professorId === profId &&
          s.dayOfWeek === day &&
          timeOverlap(s.startTime, s.endTime, start, end)
      )
    }
    const isClassSlot = (day: number, start: string, end: string) => {
      return existingSlots
        .filter((s) => s.classId === classId)
        .some((s) => s.dayOfWeek === day && timeOverlap(s.startTime, s.endTime, start, end))
    }

    const created: { subject: string; dayOfWeek: number; startTime: string; endTime: string; room: string | null; professorId: number | null }[] = []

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
      slotDurationSteps: number
    ): Promise<boolean> => {
      if (slotDurationSteps < 1 || slotDurationSteps > 4) return false
      const maxI = TIME_OPTIONS.length - 1 - slotDurationSteps
      const shuffled = shuffle(timeDayPairs)
      for (const { i, day } of shuffled) {
        if (i > maxI) continue
        const startTime = TIME_OPTIONS[i]
        const endTime = TIME_OPTIONS[i + slotDurationSteps]
        if (overlapsLunchBreak(startTime, endTime)) continue
        if (isClassSlot(day, startTime, endTime)) continue
        let profId: number | null = null
        if (profIds.length > 0) {
          const shuffledProfs = shuffle(profIds)
          for (const pid of shuffledProfs) {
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
          (display) => isRoomBusy(day, startTime, endTime, display)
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

    const slots = await prisma.classScheduleSlot.findMany({
      where: { classId },
      orderBy: [{ dayOfWeek: "asc" }, { startTime: "asc" }],
      include: {
        professor: { select: { id: true, firstName: true, lastName: true, email: true } },
      },
    })
    const slotsWithDisplayName = slots.map((s) => ({
      ...s,
      professorDisplayName: s.professor
        ? [s.professor.firstName, s.professor.lastName].filter(Boolean).join(" ").trim() || s.professor.email || "Professeur"
        : "Non assigné",
    }))
    await notifyAllAdmins({
      type: "emploi",
      title: "Emploi du temps généré",
      message: `Classe ${classe.name} : ${created.length} créneau(x) créé(s).`,
      linkUrl: `/admin/classes/${classId}`,
      entityType: "Classe",
      entityId: classId,
      excludeAdminId: payload.adminId,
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
        message: `L'emploi du temps de votre classe (${classe.name}) a été mis à jour.`,
        linkUrl: "/dashboard",
        entityType: "Classe",
        entityId: classId,
      })
      // Pas de notification parent pour l'EDT : évite la confusion (le parent n'est notifié que pour absence, bulletin, message, attestation, transport).
    }
    return successResponse({ created: created.length, slots: slotsWithDisplayName })
  } catch (e) {
    logger.error("[admin/classes/[id]/schedule/generate] POST Error", { error: e })
    return errorResponse("Erreur lors de la génération de l'emploi du temps", 500)
  }
}
