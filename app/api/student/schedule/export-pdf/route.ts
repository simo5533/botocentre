/**
 * GET — Téléchargement direct PDF emploi du temps de la classe de l'élève
 */

import { type NextRequest } from "next/server"
import { requireAuth } from "@/lib/auth"
import { prisma } from "@/database/db"
import { errorResponse } from "@/lib/api-response"
import { logger } from "@/lib/logger"
import { pdfUint8ToBody } from "@/lib/pdf-response"
import { generateClassSchedulePdf } from "@/lib/schedule-pdf-server"

export async function GET(_req: NextRequest) {
  try {
    const payload = await requireAuth()
    const studentId = payload.studentId
    if (!studentId) return errorResponse("Authentification requise", 401)

    const student = await prisma.student.findUnique({
      where: { id: studentId },
      select: { classId: true },
    })
    if (!student?.classId) {
      return errorResponse("Aucune classe assignée", 404)
    }

    const { pdfBytes, filename } = await generateClassSchedulePdf(student.classId)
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
