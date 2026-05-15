import { prisma } from '@/database/db'
import { haversineMeters } from '@/lib/geo/haversine'
import {
  MAX_ACCURACY_M_FOR_NOTIFY,
  NOTIFY_MIN_DISTANCE_M,
  NOTIFY_MIN_INTERVAL_MS,
  TRIP_STATUS,
  TRANSPORT_NOTIF_TYPES,
} from './constants'
import { checkNearStopNotifications, notifyParentsOnTrip, purgeOldTransportLocations } from './notification-service'

export interface RecordLocationInput {
  tripId: number
  driverId: number
  lat: number
  lng: number
  accuracy?: number | null
  speed?: number | null
  heading?: number | null
}

export async function startTrip(params: {
  transportId: number
  routeId: number
  driverId: number
  lat?: number | null
  lng?: number | null
  driverConsentedAt?: Date | null
}) {
  const transport = await prisma.busTransport.findFirst({
    where: { id: params.transportId, driverId: params.driverId, status: 'ACTIVE' },
  })
  if (!transport) throw new Error('Bus non assigné à ce chauffeur')

  const active = await prisma.transportTrip.findFirst({
    where: { driverId: params.driverId, status: { in: [TRIP_STATUS.STARTED, TRIP_STATUS.PAUSED] } },
  })
  if (active) throw new Error('Un trajet est déjà en cours')

  const route = await prisma.transportRoute.findFirst({
    where: { id: params.routeId, isActive: true },
  })
  if (!route) throw new Error('Ligne inactive ou introuvable')

  const trip = await prisma.transportTrip.create({
    data: {
      transportId: params.transportId,
      routeId: params.routeId,
      driverId: params.driverId,
      status: TRIP_STATUS.STARTED,
      startLat: params.lat ?? null,
      startLng: params.lng ?? null,
      lastLat: params.lat ?? null,
      lastLng: params.lng ?? null,
      lastLocationAt: params.lat != null ? new Date() : null,
      driverConsentedAt: params.driverConsentedAt ?? new Date(),
    },
    include: {
      transport: { select: { name: true, plateNumber: true } },
      route: { select: { name: true } },
    },
  })

  await notifyParentsOnTrip(
    trip.id,
    TRANSPORT_NOTIF_TYPES.TRIP_STARTED,
    `Le bus ${transport.name} a démarré la ligne « ${route.name} ».`,
    params.lat ?? null,
    params.lng ?? null
  )

  return trip
}

export async function recordTripLocation(input: RecordLocationInput) {
  const trip = await prisma.transportTrip.findUnique({
    where: { id: input.tripId },
    include: { transport: { select: { name: true } }, route: { select: { name: true } } },
  })
  if (!trip) throw new Error('Trajet introuvable')
  if (trip.driverId !== input.driverId) throw new Error('Accès refusé')
  if (trip.status !== TRIP_STATUS.STARTED) throw new Error('Le trajet n\'est pas actif')

  await prisma.transportLocation.create({
    data: {
      tripId: input.tripId,
      lat: input.lat,
      lng: input.lng,
      accuracy: input.accuracy ?? null,
      speed: input.speed ?? null,
      heading: input.heading ?? null,
    },
  })

  let addedDistance = 0
  if (trip.lastLat != null && trip.lastLng != null) {
    addedDistance = haversineMeters(trip.lastLat, trip.lastLng, input.lat, input.lng)
  }

  const now = new Date()
  const updated = await prisma.transportTrip.update({
    where: { id: input.tripId },
    data: {
      lastLat: input.lat,
      lastLng: input.lng,
      lastLocationAt: now,
      totalDistanceMeters: { increment: addedDistance },
    },
  })

  const accuracyOk =
    input.accuracy == null || input.accuracy <= MAX_ACCURACY_M_FOR_NOTIFY

  if (accuracyOk) {
    const shouldNotifyDistance =
      updated.lastNotifiedLat == null ||
      updated.lastNotifiedLng == null ||
      haversineMeters(updated.lastNotifiedLat, updated.lastNotifiedLng, input.lat, input.lng) >=
        NOTIFY_MIN_DISTANCE_M

    const shouldNotifyTime =
      !updated.lastNotifiedAt ||
      now.getTime() - updated.lastNotifiedAt.getTime() >= NOTIFY_MIN_INTERVAL_MS

    if (shouldNotifyDistance && shouldNotifyTime) {
      await prisma.transportTrip.update({
        where: { id: input.tripId },
        data: {
          lastNotifiedLat: input.lat,
          lastNotifiedLng: input.lng,
          lastNotifiedAt: now,
        },
      })
      await notifyParentsOnTrip(
        input.tripId,
        TRANSPORT_NOTIF_TYPES.EVERY_500M,
        `Le bus ${trip.transport.name} progresse sur « ${trip.route.name} » (position mise à jour).`,
        input.lat,
        input.lng
      )
    }

    await checkNearStopNotifications(input.tripId, input.lat, input.lng)
  }

  void purgeOldTransportLocations()

  return updated
}

export async function pauseTrip(tripId: number, driverId: number) {
  const trip = await prisma.transportTrip.findUnique({ where: { id: tripId } })
  if (!trip || trip.driverId !== driverId) throw new Error('Trajet introuvable')
  if (trip.status !== TRIP_STATUS.STARTED) throw new Error('Impossible de mettre en pause')

  return prisma.transportTrip.update({
    where: { id: tripId },
    data: { status: TRIP_STATUS.PAUSED },
  })
}

export async function finishTrip(tripId: number, driverId: number) {
  const trip = await prisma.transportTrip.findUnique({
    where: { id: tripId },
    include: { transport: { select: { name: true } }, route: { select: { name: true } } },
  })
  if (!trip || trip.driverId !== driverId) throw new Error('Trajet introuvable')
  if (trip.status === TRIP_STATUS.FINISHED) throw new Error('Trajet déjà terminé')

  const finished = await prisma.transportTrip.update({
    where: { id: tripId },
    data: { status: TRIP_STATUS.FINISHED, finishedAt: new Date() },
  })

  await notifyParentsOnTrip(
    tripId,
    TRANSPORT_NOTIF_TYPES.TRIP_FINISHED,
    `Le bus ${trip.transport.name} a terminé la ligne « ${trip.route.name} ».`,
    trip.lastLat,
    trip.lastLng
  )

  return finished
}
