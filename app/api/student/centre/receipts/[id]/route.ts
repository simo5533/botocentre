import { NextResponse } from 'next/server'
import { requireAuth } from '@/lib/auth'
import { prisma } from '@/database/db'
import { receiptPdf } from '@/lib/centre/receipt'
import { errorResponse } from '@/lib/api-response'
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const auth = await requireAuth()
    if (!auth.studentId) return errorResponse('Connexion requise', 401)
    const id = Number((await params).id)
    if (!Number.isInteger(id) || id < 1) return errorResponse('Identifiant invalide', 400)
    const own = await prisma.studentMonthlyPaymentEntry.findFirst({
      where: { id, studentId: auth.studentId },
      select: { id: true },
    })
    if (!own) return errorResponse('Reçu introuvable', 404)
    const receipt = await receiptPdf(id)
    if (!receipt) return errorResponse('Reçu introuvable', 404)
    return new NextResponse(receipt.bytes as BodyInit, {
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="${receipt.number}.pdf"`,
        'Cache-Control': 'no-store',
      },
    })
  } catch {
    return errorResponse('Reçu indisponible', 500)
  }
}
