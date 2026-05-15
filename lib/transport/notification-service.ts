import { prisma } from '@/database/db'
import { logger } from '@/lib/logger'
import { NEAR_STOP_RADIUS_M, TRANSPORT_NOTIF_TYPES } from './constants'
import { haversineMeters } from '@/lib/geo/haversine'

export async function notifyParentsOnTrip(
  tripId: number,
  type: string,
  message: string,
  lat?: number | null,
  lng?: number | null
): Promise<void> {
  try {
    const trip = await prisma.transportTrip.findUnique({
      where: { id: tripId },
      select: {
        routeId: true,
        route: {
          select: {
            routeStudents: {
              select: { parentId: true, student: { select: { firstName: true, lastName: true } } },
            },
          },
        },
      },
    })
    if (!trip) return

    const parentIds = new Set<number>()
    for (const rs of trip.route.routeStudents) {
      if (rs.parentId != null) parentIds.add(rs.parentId)
    }
    if (parentIds.size === 0) return

    for (const parentId of parentIds) {
      await prisma.transportNotification.create({
        data: { tripId, parentId, type, message, lat: lat ?? null, lng: lng ?? null },
      })
      await prisma.parentNotification.create({
        data: {
          parentId,
          type: 'transport',
          title: 'Transport scolaire',
          message,
        },
      })
    }
  } catch (e) {
    logger.error('[transport] notifyParentsOnTrip failed', { tripId, type, error: e })
  }
}

export async function checkNearStopNotifications(
  tripId: number,
  lat: number,
  lng: number
): Promise<void> {
  const trip = await prisma.transportTrip.findUnique({
    where: { id: tripId },
    select: {
      route: {
        select: {
          routeStudents: {
            where: { stopLat: { not: null }, stopLng: { not: null } },
            select: {
              parentId: true,
              stopName: true,
              stopLat: true,
              stopLng: true,
              student: { select: { firstName: true, lastName: true } },
            },
          },
        },
      },
    },
  })
  if (!trip) return

  for (const rs of trip.route.routeStudents) {
    if (rs.parentId == null || rs.stopLat == null || rs.stopLng == null) continue
    const dist = haversineMeters(lat, lng, rs.stopLat, rs.stopLng)
    if (dist > NEAR_STOP_RADIUS_M) continue

    const childName = `${rs.student.firstName} ${rs.student.lastName}`.trim()
    const stopLabel = rs.stopName?.trim() || 'votre arrêt'
    const already = await prisma.transportNotification.findFirst({
      where: {
        tripId,
        parentId: rs.parentId,
        type: TRANSPORT_NOTIF_TYPES.NEAR_STOP,
        message: { contains: stopLabel },
      },
    })
    if (already) continue

    const message = `Le bus approche de l'arrêt « ${stopLabel} » (${childName}).`
    await prisma.transportNotification.create({
      data: {
        tripId,
        parentId: rs.parentId,
        type: TRANSPORT_NOTIF_TYPES.NEAR_STOP,
        message,
        lat,
        lng,
      },
    })
    await prisma.parentNotification.create({
      data: {
        parentId: rs.parentId,
        type: 'transport',
        title: 'Bus proche de l\'arrêt',
        message,
      },
    })
  }
}

/** Supprime les positions GPS plus anciennes que LOCATION_RETENTION_DAYS. */
export async function purgeOldTransportLocations(): Promise<number> {
  const cutoff = new Date()
  cutoff.setDate(cutoff.getDate() - 7)
  const result = await prisma.transportLocation.deleteMany({
    where: { createdAt: { lt: cutoff } },
  })
  return result.count
}
