import { type NextRequest } from 'next/server'
import { requireParent } from '@/lib/parent-auth'
import { prisma } from '@/database/db'
import { successResponse, errorResponse } from '@/lib/api-response'

export async function GET(req: NextRequest) {
  try {
    const parent = await requireParent(req)

    const routeStudents = await prisma.routeStudent.findMany({
      where: { parentId: parent.parentId },
      include: {
        route: { select: { id: true, name: true, startPointName: true, endPointName: true } },
        student: { select: { id: true, firstName: true, lastName: true } },
      },
    })

    const routeIds = [...new Set(routeStudents.map((rs) => rs.routeId))]
    const activeTrips =
      routeIds.length === 0
        ? []
        : await prisma.transportTrip.findMany({
            where: {
              routeId: { in: routeIds },
              status: { in: ['STARTED', 'PAUSED'] },
            },
            include: {
              transport: { select: { name: true, plateNumber: true } },
              route: { select: { name: true } },
            },
            orderBy: { startedAt: 'desc' },
          })

    const notifications = await prisma.transportNotification.findMany({
      where: { parentId: parent.parentId },
      orderBy: { createdAt: 'desc' },
      take: 20,
    })

    return successResponse({
      routes: routeStudents,
      activeTrips,
      notifications,
    })
  } catch (e) {
    const msg = e instanceof Error ? e.message : 'Non authentifié'
    return errorResponse(msg, 401)
  }
}
