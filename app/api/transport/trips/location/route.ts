import { type NextRequest } from 'next/server'
import { z } from 'zod'
import { requireDriver } from '@/lib/driver-auth'
import { successResponse, errorResponse } from '@/lib/api-response'
import { recordTripLocation } from '@/lib/transport/trip-service'

const schema = z.object({
  tripId: z.number().int().positive(),
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
  accuracy: z.number().optional().nullable(),
  speed: z.number().optional().nullable(),
  heading: z.number().optional().nullable(),
})

export async function POST(req: NextRequest) {
  try {
    const driver = await requireDriver()
    const body = await req.json()
    const parsed = schema.safeParse(body)
    if (!parsed.success) return errorResponse('Données invalides', 400)

    const trip = await recordTripLocation({
      tripId: parsed.data.tripId,
      driverId: driver.adminId,
      lat: parsed.data.lat,
      lng: parsed.data.lng,
      accuracy: parsed.data.accuracy,
      speed: parsed.data.speed,
      heading: parsed.data.heading,
    })
    return successResponse({ trip })
  } catch (e) {
    const msg = e instanceof Error ? e.message : 'Erreur'
    return errorResponse(msg, 400)
  }
}
