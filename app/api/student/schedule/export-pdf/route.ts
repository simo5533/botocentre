/**
 * GET — Téléchargement direct PDF emploi du temps de la classe de l'élève
 */

import { type NextRequest } from "next/server"
import { requireAuth } from "@/lib/auth"
import { scheduleSlotsForStudent } from "@/lib/subjects/groups"
import { errorResponse } from "@/lib/api-response"
import { logger } from "@/lib/logger"
import { pdfUint8ToBody } from "@/lib/pdf-response"
import { buildPersonalSchedulePdf } from "@/lib/schedule-pdf-server"

export async function GET(_req: NextRequest) {
  try {
    const payload = await requireAuth()
    const studentId = payload.studentId
    if (!studentId) return errorResponse("Authentification requise", 401)

    const { slots } = await scheduleSlotsForStudent(studentId)
    if (!slots.length) return errorResponse("Aucune séance programmée", 404)
    const pdfBytes = await buildPersonalSchedulePdf(slots)
    const filename = "mon-emploi-du-temps.pdf"
    return new Response(pdfUint8ToBody(pdfBytes), {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="${filename}"`,
      },
    })
  } catch (e) {
    const msg = e instanceof Error ? e.message : "Erreur export PDF"
    logger.error("[student/schedule/export-pdf] GET", { error: e })
    if (msg.includes("Aucun créneau")) return errorResponse(msg, 404)
    return errorResponse("Erreur lors de la génération de l'emploi du temps PDF", 500)
  }
}
