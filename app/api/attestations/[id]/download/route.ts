import { type NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/db"
import { requireAuth } from "@/lib/auth"
import { attestationIdSchema } from "@/lib/validations"
import { NotFoundError, ValidationError, AuthorizationError } from "@/lib/errors"
import { logDataAccess } from "@/lib/audit"
import { logger } from "@/lib/logger"
import { generateAndStoreAttestation } from "@/lib/pdf-generator"
import { readFile } from "fs/promises"
import { join } from "path"

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    // SECURITY: Require authentication
    const payload = await requireAuth()
    const authenticatedStudentId = payload.studentId

    const { id } = await params

    // Validate attestation ID
    const validationResult = attestationIdSchema.safeParse(id)
    if (!validationResult.success) {
      return NextResponse.json({ error: "ID d'attestation invalide" }, { status: 400 })
    }

    const attestationId = validationResult.data

    // OPTIMIZATION: Use select instead of include to avoid over-fetching
    // Only fetch the fields we need: student name for PDF generation
    const attestation = await prisma.attestationRequest.findUnique({
      where: { id: attestationId },
      select: {
        id: true,
        studentId: true,
        status: true,
        createdAt: true,
        downloadUrl: true,
        student: {
          select: {
            firstName: true,
            lastName: true,
          },
        },
      },
    })

    if (!attestation) {
      throw new NotFoundError("Attestation")
    }

    // SECURITY: Ensure user can only download their own attestations
    if (attestation.studentId !== authenticatedStudentId) {
      throw new AuthorizationError("Vous ne pouvez télécharger que vos propres attestations")
    }

    // Téléchargement autorisé uniquement si l'attestation est validée (TERMINEE)
    if (attestation.status !== "TERMINEE") {
      throw new ValidationError(
        "Cette attestation n'est pas encore validée. Elle sera disponible après validation par l'administration."
      )
    }

    // Check if PDF already exists
    let pdfBuffer: Buffer

    if (attestation.downloadUrl) {
      try {
        // Try to read existing PDF file
        const filePath = join(process.cwd(), 'public', attestation.downloadUrl)
        pdfBuffer = await readFile(filePath)
      } catch (error) {
        // PDF file doesn't exist, generate it
        logger.warn(`[attestations/download] PDF file not found at ${attestation.downloadUrl}, generating new one`)
        const { pdfBytes } = await generateAndStoreAttestation(attestationId)
        pdfBuffer = Buffer.from(pdfBytes)
      }
    } else {
      // No PDF exists, generate it
      logger.info(`[attestations/download] Generating PDF for attestation ${attestationId}`)
      const { pdfBytes } = await generateAndStoreAttestation(attestationId)
      pdfBuffer = Buffer.from(pdfBytes)
    }

    // Log data access
    await logDataAccess(
      'STUDENT',
      authenticatedStudentId,
      'ATTESTATION_REQUEST',
      'DOWNLOAD',
      attestationId,
      { attestationId },
      req.headers.get('x-forwarded-for') || undefined,
      req.headers.get('user-agent') || undefined
    )

    // Retourner le PDF avec les headers appropriés
    // Convertir Buffer en Uint8Array pour NextResponse
    return new NextResponse(new Uint8Array(pdfBuffer), {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="attestation-scolarite-${attestation.id}.pdf"`,
        "Content-Length": pdfBuffer.length.toString(),
      },
    })
  } catch (error) {
    if (error instanceof NotFoundError || error instanceof ValidationError || error instanceof AuthorizationError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.statusCode }
      )
    }
    logger.error("[attestations/download] ERROR", error)
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 })
  }
}

