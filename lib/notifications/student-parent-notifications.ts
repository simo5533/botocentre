/**
 * Notifications étudiants et parents (bulletin, emploi du temps, etc.)
 */

import { prisma } from "../db"
import { logger } from "../logger"

export type StudentNotificationType = "bulletin" | "emploi" | "absence" | "message" | "orientation" | "autre"

export interface NotifyStudentsParams {
  type: StudentNotificationType
  title: string
  message?: string | null
  linkUrl?: string | null
  entityType?: string | null
  entityId?: number | null
}

export interface NotifyParentsParams {
  type: string // "absence" | "bulletin" | "emploi" | ...
  title: string
  message?: string | null
}

/**
 * Crée une notification pour chaque étudiant dont l'id est dans studentIds.
 */
export async function notifyStudents(
  studentIds: number[],
  params: NotifyStudentsParams
): Promise<void> {
  const { type, title, message, linkUrl, entityType, entityId } = params
  if (studentIds.length === 0) return
  try {
    await prisma.studentNotification.createMany({
      data: studentIds.map((studentId) => ({
        studentId,
        type,
        title,
        message: message ?? null,
        linkUrl: linkUrl ?? null,
        entityType: entityType ?? null,
        entityId: entityId ?? null,
      })),
    })
  } catch (e) {
    logger.error("[student-notifications] notifyStudents failed", { error: e, type, title })
  }
}

/**
 * Crée une notification pour le parent de chaque étudiant (si parentId existe).
 */
export async function notifyParentsOfStudents(
  studentIds: number[],
  params: NotifyParentsParams
): Promise<void> {
  const { type, title, message } = params
  if (studentIds.length === 0) return
  try {
    const students = await prisma.student.findMany({
      where: { id: { in: studentIds }, parentId: { not: null } },
      select: { parentId: true, firstName: true, lastName: true },
    })
    const byParent = new Map<number, string[]>()
    for (const s of students) {
      if (s.parentId == null) continue
      const name = `${s.firstName} ${s.lastName}`.trim()
      if (!byParent.has(s.parentId)) byParent.set(s.parentId, [])
      byParent.get(s.parentId)!.push(name)
    }
    for (const [parentId, names] of byParent) {
      const childList = names.length === 1 ? names[0] : names.join(", ")
      await prisma.parentNotification.create({
        data: {
          parentId,
          type,
          title,
          message: message ?? `Concerné(s) : ${childList}.`,
        },
      })
    }
  } catch (e) {
    logger.error("[parent-notifications] notifyParentsOfStudents failed", { error: e, type, title })
  }
}
