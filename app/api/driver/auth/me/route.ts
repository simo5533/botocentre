import { requireDriver } from '@/lib/driver-auth'
import { prisma } from '@/database/db'
import { successResponse, errorResponse } from '@/lib/api-response'

export async function GET() {
  try {
    const driver = await requireDriver()
    const admin = await prisma.admin.findUnique({
      where: { id: driver.adminId },
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        busTransportsAsDriver: {
          where: { status: 'ACTIVE' },
          select: { id: true, name: true, plateNumber: true },
        },
      },
    })
    if (!admin) return errorResponse('Compte introuvable', 404)

    const activeTrip = await prisma.transportTrip.findFirst({
      where: {
        driverId: driver.adminId,
        status: { in: ['STARTED', 'PAUSED'] },
      },
      include: {
        route: { select: { id: true, name: true } },
        transport: { select: { id: true, name: true, plateNumber: true } },
      },
    })

    return successResponse({ driver: admin, activeTrip })
  } catch (e) {
    const msg = e instanceof Error ? e.message : 'Non authentifié'
    return errorResponse(msg, 401)
  }
}
