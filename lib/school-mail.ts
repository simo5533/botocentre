/**
 * Destinataires « école » pour alertes (communication parents, rapports prof).
 * SCHOOL_MAIL_TO : e-mails séparés par des virgules. Sinon : tous les admins actifs.
 */

import { prisma } from "@/database/db"

export async function getSchoolRecipientEmails(): Promise<string[]> {
  const raw = process.env.SCHOOL_MAIL_TO?.trim()
  if (raw) {
    const list = raw
      .split(",")
      .map((s) => s.trim().toLowerCase())
      .filter((s) => s.includes("@"))
    if (list.length > 0) return [...new Set(list)]
  }
  const admins = await prisma.admin.findMany({
    where: { isActive: true },
    select: { email: true },
  })
  return [...new Set(admins.map((a) => a.email.trim().toLowerCase()).filter(Boolean))]
}
