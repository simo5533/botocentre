import { type NextRequest } from 'next/server'
import { requireAdmin } from '@/lib/admin-auth'
import { prisma } from '@/database/db'
import { successResponse, errorResponse } from '@/lib/api-response'

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdmin()
    const { id } = await params
    const tripId = parseInt(id, 10)
    if (Number.isNaN(tripId)) return errorResponse('ID invalide', 400)

    const trip = await prisma.transportTrip.findUnique({
      where: { id: tripId },
      include: {
        transport: true,
        route: {
          include: {
            routeStudents: {
              include: {
                student: { select: { id: true, firstName: true, lastName: true } },
                parent: { select: { id: true, email: true } },
              },
            },
          },
        },
        driver: { select: { id: true, firstName: true, lastName: true, email: true } },
        locations: {
          orderBy: { createdAt: 'desc' },
          take: 50,
        },
      },
    })
    if (!trip) return errorResponse('Trajet introuvable', 404)

    return successResponse({ trip })
  } catch (e) {
    const msg = e instanceof Error ? e.message : 'Erreur'
    return errorResponse(msg, 401)
  }
}
