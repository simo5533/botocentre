import { type NextRequest } from 'next/server'
import { z } from 'zod'
import { requireDriver } from '@/lib/driver-auth'
import { successResponse, errorResponse } from '@/lib/api-response'
import { startTrip } from '@/lib/transport/trip-service'

const schema = z.object({
  transportId: z.number().int().positive(),
  routeId: z.number().int().positive(),
  lat: z.number().optional(),
  lng: z.number().optional(),
  driverConsented: z.boolean().optional(),
})

export async function POST(req: NextRequest) {
  try {
    const driver = await requireDriver()
    const body = await req.json()
    const parsed = schema.safeParse(body)
    if (!parsed.success) return errorResponse('Données invalides', 400)

    const trip = await startTrip({
      transportId: parsed.data.transportId,
      routeId: parsed.data.routeId,
      driverId: driver.adminId,
      lat: parsed.data.lat,
      lng: parsed.data.lng,
      driverConsentedAt: parsed.data.driverConsented ? new Date() : undefined,
    })
    return successResponse({ trip })
  } catch (e) {
    const msg = e instanceof Error ? e.message : 'Erreur'
    return errorResponse(msg, 400)
  }
}
