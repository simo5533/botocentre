import { NextResponse } from 'next/server'
import { requireAdmin } from '@/lib/admin-auth'
import { receiptPdf } from '@/lib/centre/receipt'
import { errorResponse } from '@/lib/api-response'
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const admin = await requireAdmin()
    if (!['ADMIN', 'SUPER_ADMIN', 'SCOLARITE'].includes(admin.role))
      return errorResponse('Accès refusé', 403)
    const id = Number((await params).id)
    if (!Number.isInteger(id) || id < 1) return errorResponse('Identifiant invalide', 400)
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
