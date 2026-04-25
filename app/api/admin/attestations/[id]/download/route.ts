/**
 * Admin – Télécharger le PDF d'une attestation
 * GET: retourne le PDF (génère si nécessaire)
 */

import { type NextRequest, NextResponse } from "next/server"
import { requireAdmin } from "@/lib/admin-auth"
import { prisma } from "@/database/db"
import { logger } from "@/lib/logger"
import { generateAndStoreAttestation } from "@/lib/pdf-generator"
import { readFile } from "fs/promises"
import { join } from "path"

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdmin()
    const { id: idParam } = await params
    const id = parseInt(idParam, 10)
    if (isNaN(id)) {
      return NextResponse.json({ error: "ID invalide" }, { status: 400 })
    }

    const attestation = await prisma.attestationRequest.findUnique({
      where: { id },
      select: {
        id: true,
        status: true,
        downloadUrl: true,
        student: { select: { firstName: true, lastName: true } },
      },
    })

    if (!attestation) {
      return NextResponse.json({ error: "Attestation non trouvée" }, { status: 404 })
    }

    let pdfBuffer: Buffer
    if (attestation.downloadUrl) {
      try {
        const filePath = join(process.cwd(), "public", attestation.downloadUrl)
        pdfBuffer = await readFile(filePath)
      } catch {
        const { pdfBytes } = await generateAndStoreAttestation(id)
        pdfBuffer = Buffer.from(pdfBytes)
      }
    } else {
      const { pdfBytes } = await generateAndStoreAttestation(id)
      pdfBuffer = Buffer.from(pdfBytes)
    }

    return new NextResponse(new Uint8Array(pdfBuffer), {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="attestation-${attestation.student.lastName}-${id}.pdf"`,
        "Content-Length": pdfBuffer.length.toString(),
      },
    })
  } catch (e) {
    logger.error("[admin/attestations/download] Error", { error: e })
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 })
  }
}
