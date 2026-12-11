import { NextRequest } from 'next/server'
import { timingSafeEqual } from 'crypto'
import { billingSettings, generateInvoices, sendPaymentReminders } from '@/lib/centre/billing'
import { centreDate } from '@/lib/centre/rules'
import { successResponse, errorResponse } from '@/lib/api-response'
import { logger } from '@/lib/logger'
export const runtime = 'nodejs'
export const maxDuration = 60
export async function GET(req: NextRequest) {
  const secret = process.env.CRON_SECRET
  if (!secret) return errorResponse('CRON_SECRET non configuré', 503)
  const actual = Buffer.from(req.headers.get('authorization') ?? ''),
    expected = Buffer.from(`Bearer ${secret}`)
  if (actual.length !== expected.length || !timingSafeEqual(actual, expected))
    return errorResponse('Non autorisé', 401)
  try {
    const settings = await billingSettings()
    if (!settings.automatic)
      return successResponse({ skipped: true, reason: 'Rappels automatiques désactivés' })
    const generation = await generateInvoices(centreDate().slice(0, 7))
    return successResponse({ ...generation, ...(await sendPaymentReminders()) })
  } catch (error) {
    logger.error('[cron/centre-billing]', { error })
    return errorResponse('Traitement des échéances échoué', 500)
  }
}
