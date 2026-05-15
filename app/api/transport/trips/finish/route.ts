import { type NextRequest } from 'next/server'
import { z } from 'zod'
import { requireDriver } from '@/lib/driver-auth'
import { successResponse, errorResponse } from '@/lib/api-response'
import { finishTrip } from '@/lib/transport/trip-service'

const schema = z.object({ tripId: z.number().int().positive() })

export async function POST(req: NextRequest) {
  try {
    const driver = await requireDriver()
    const body = await req.json()
    const parsed = schema.safeParse(body)
    if (!parsed.success) return errorResponse('Données invalides', 400)

    const trip = await finishTrip(parsed.data.tripId, driver.adminId)
    return successResponse({ trip })
  } catch (e) {
    const msg = e instanceof Error ? e.message : 'Erreur'
    return errorResponse(msg, 400)
  }
}
