/**
 * POST – Extraction bulletin scolaire scanné (PDF) → Excel
 * multipart/form-data, champ « file » (PDF)
 * ?format=xlsx (défaut) | json
 */

import { type NextRequest } from "next/server"
import { requireAdmin } from "@/lib/admin-auth"
import { errorResponse } from "@/lib/api-response"
import { logger } from "@/lib/logger"
import { extractBulletinPdfToExcel } from "@/lib/bulletin-pdf-extract"

const MAX_PDF_BYTES = 15 * 1024 * 1024
export const runtime = "nodejs"
export const maxDuration = 180

export async function POST(req: NextRequest) {
  try {
    await requireAdmin()

    const form = await req.formData()
    const file = form.get("file")
    if (!file || !(file instanceof File)) {
      return errorResponse("Fichier PDF requis (champ « file »)", 400)
    }
    if (file.type !== "application/pdf" && !file.name.toLowerCase().endsWith(".pdf")) {
      return errorResponse("Seuls les fichiers PDF sont acceptés", 400)
    }
    if (file.size === 0) return errorResponse("Fichier vide", 400)
    if (file.size > MAX_PDF_BYTES) {
      return errorResponse("PDF trop volumineux (max 15 Mo)", 400)
    }

    const buffer = Buffer.from(await file.arrayBuffer())
    const { data, xlsx } = await extractBulletinPdfToExcel(buffer, file.name || "bulletin.pdf")

    const format = req.nextUrl.searchParams.get("format") ?? "xlsx"
    if (format === "json") {
      return Response.json({ success: true, data })
    }

    const baseName = file.name.replace(/\.pdf$/i, "") || "bulletin_scolaire"
    const filename = `${baseName}_extrait.xlsx`

    return new Response(new Uint8Array(xlsx), {
      status: 200,
      headers: {
        "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": `attachment; filename="${filename}"`,
      },
    })
  } catch (e) {
    const message = e instanceof Error ? e.message : "Erreur extraction PDF"
    logger.error("[admin/bulletin/extract-pdf] POST Error", { error: e })
    return errorResponse(message, 500)
  }
}
