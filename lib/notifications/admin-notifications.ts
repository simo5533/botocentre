/**
 * Notifications pour tout le personnel admin (absences, bulletins, emploi du temps, etc.)
 * Crée une notification pour chaque admin actif.
 */

import { prisma } from "../db"
import { logger } from "../logger"

export type AdminNotificationType =
  | "absence"
  | "bulletin"
  | "emploi"
  | "attestation"
  | "message"
  | "reclamation"
  | "rapport_prof"
  | "autre"

export interface NotifyAllAdminsParams {
  type: AdminNotificationType
  title: string
  message?: string | null
  linkUrl?: string | null
  entityType?: string | null
  entityId?: number | null
  /** Exclure cet adminId (ex. l'acteur qui a déclenché l'action) */
  excludeAdminId?: number | null
}

/**
 * Crée une notification pour tous les admins actifs (sauf excludeAdminId si fourni).
 */
export async function notifyAllAdmins(params: NotifyAllAdminsParams): Promise<void> {
  const { type, title, message, linkUrl, entityType, entityId, excludeAdminId } = params
  try {
    const admins = await prisma.admin.findMany({
      where: { isActive: true, ...(excludeAdminId != null ? { id: { not: excludeAdminId } } : {}) },
      select: { id: true },
    })
    if (admins.length === 0) return
    await prisma.adminNotification.createMany({
      data: admins.map((a) => ({
        adminId: a.id,
        type,
        title,
        message: message ?? null,
        linkUrl: linkUrl ?? null,
        entityType: entityType ?? null,
        entityId: entityId ?? null,
      })),
    })
  } catch (e) {
    logger.error("[admin-notifications] notifyAllAdmins failed", { error: e, type, title })
  }
}
