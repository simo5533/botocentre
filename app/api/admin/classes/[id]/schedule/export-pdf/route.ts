/**
 * GET — Téléchargement direct PDF emploi du temps d'une classe (admin)
 */

import { type NextRequest } from "next/server"
import { requireAdmin } from "@/lib/admin-auth"
import { errorResponse } from "@/lib/api-response"
import { logger } from "@/lib/logger"
import { pdfUint8ToBody } from "@/lib/pdf-response"
import { generateClassSchedulePdf } from "@/lib/schedule-pdf-server"

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    await requireAdmin()
    const { id: idParam } = await params
    const classId = parseInt(idParam, 10)
    if (isNaN(classId)) return errorResponse("Identifiant de groupe invalide", 400)

    const { pdfBytes, filename } = await generateClassSchedulePdf(classId)
    return new Response(pdfUint8ToBody(pdfBytes), {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="${filename}"`,
      },
    })
  } catch (e) {
    const msg = e instanceof Error ? e.message : "Erreur export PDF"
    logger.error("[admin/classes/schedule/export-pdf] GET", { error: e })
    if (msg.includes("introuvable")) return errorResponse(msg, 404)
    if (msg.includes("Aucun créneau")) return errorResponse(msg, 404)
    return errorResponse("Erreur lors de la génération de l'emploi du temps PDF", 500)
  }
}
