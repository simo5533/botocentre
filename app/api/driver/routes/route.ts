import { requireDriver } from '@/lib/driver-auth'
import { prisma } from '@/database/db'
import { successResponse, errorResponse } from '@/lib/api-response'

/** Lignes actives pour le chauffeur connecté (bus assigné). */
export async function GET() {
  try {
    const driver = await requireDriver()

    const buses = await prisma.busTransport.findMany({
      where: { driverId: driver.adminId, status: 'ACTIVE' },
      select: { id: true, name: true, plateNumber: true },
    })

    const routes = await prisma.transportRoute.findMany({
      where: { isActive: true },
      orderBy: { name: 'asc' },
      select: { id: true, name: true, startPointName: true, endPointName: true },
    })

    return successResponse({ buses, routes })
  } catch (e) {
    const msg = e instanceof Error ? e.message : 'Non authentifié'
    return errorResponse(msg, 401)
  }
}
