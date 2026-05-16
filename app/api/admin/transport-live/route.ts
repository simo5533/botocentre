import { type NextRequest } from 'next/server'
import { z } from 'zod'
import { requireAdmin } from '@/lib/admin-auth'
import { prisma } from '@/database/db'
import { successResponse, errorResponse } from '@/lib/api-response'
import {
  assignAcceptedToRoute,
  getAcceptedTransportStudents,
  getLiveRouteByStudentIds,
} from '@/lib/transport/sync-accepted-to-live'

const createBusSchema = z.object({
  name: z.string().min(1),
  plateNumber: z.string().optional(),
  driverId: z.number().int().positive().optional().nullable(),
})

const createRouteSchema = z.object({
  name: z.string().min(1),
  schoolId: z.number().int().optional().nullable(),
  startPointName: z.string().optional(),
  endPointName: z.string().optional(),
})

const assignStudentSchema = z.object({
  routeId: z.number().int().positive(),
  studentId: z.number().int().positive(),
  parentId: z.number().int().positive().optional().nullable(),
  stopName: z.string().optional(),
  stopLat: z.number().optional().nullable(),
  stopLng: z.number().optional().nullable(),
})

const updateBusDriverSchema = z.object({
  transportId: z.number().int().positive(),
  /** null = retirer le chauffeur */
  driverId: z.number().int().positive().nullable(),
})

const removeRouteStudentSchema = z.object({
  routeStudentId: z.number().int().positive(),
})

export async function GET() {
  try {
    await requireAdmin()

    const [buses, routes, activeTrips] = await Promise.all([
      prisma.busTransport.findMany({
        orderBy: { name: 'asc' },
        include: {
          driver: { select: { id: true, firstName: true, lastName: true, email: true } },
        },
      }),
      prisma.transportRoute.findMany({
        orderBy: { name: 'asc' },
        include: {
          _count: { select: { routeStudents: true } },
          routeStudents: {
            orderBy: { id: 'asc' },
            select: {
              id: true,
              studentId: true,
              stopName: true,
              stopLat: true,
              stopLng: true,
              student: {
                select: { id: true, firstName: true, lastName: true, email: true },
              },
            },
          },
        },
      }),
      prisma.transportTrip.findMany({
        where: { status: { in: ['STARTED', 'PAUSED'] } },
        include: {
          transport: { select: { id: true, name: true, plateNumber: true } },
          route: { select: { id: true, name: true } },
          driver: { select: { id: true, firstName: true, lastName: true } },
        },
        orderBy: { startedAt: 'desc' },
      }),
    ])

    const { schoolYear, students: acceptedStudents } = await getAcceptedTransportStudents()
    const liveByStudent = await getLiveRouteByStudentIds(
      acceptedStudents.map((s) => s.studentId)
    )

    const groupMap = new Map<
      number,
      {
        group: number
        address: string
        students: Array<{
          studentId: number
          firstName: string
          lastName: string
          email: string
          address: string
          liveRouteId: number | null
          liveRouteName: string | null
        }>
      }
    >()
    for (const s of acceptedStudents) {
      const g = s.transportGroup ?? 0
      if (!groupMap.has(g)) {
        groupMap.set(g, { group: g, address: s.address, students: [] })
      }
      const bucket = groupMap.get(g)!
      if (!bucket.address && s.address) bucket.address = s.address
      const live = liveByStudent.get(s.studentId) ?? null
      bucket.students.push({
        studentId: s.studentId,
        firstName: s.firstName,
        lastName: s.lastName,
        email: s.email,
        address: s.address,
        liveRouteId: live?.routeId ?? null,
        liveRouteName: live?.routeName ?? null,
      })
    }

    const acceptedGroups = Array.from(groupMap.values())
      .filter((g) => g.group > 0)
      .sort((a, b) => a.group - b.group)
      .map((g) => ({
        ...g,
        count: g.students.length,
        unassignedCount: g.students.filter((st) => !st.liveRouteId).length,
      }))

    return successResponse({
      buses,
      routes,
      activeTrips,
      schoolYear,
      acceptedGroups,
    })
  } catch (e) {
    const msg = e instanceof Error ? e.message : 'Erreur'
    return errorResponse(msg, 401)
  }
}

export async function POST(req: NextRequest) {
  try {
    await requireAdmin()
    const body = await req.json()
    const action = body?.action as string

    if (action === 'createBus') {
      const parsed = createBusSchema.safeParse(body)
      if (!parsed.success) return errorResponse('Données invalides', 400)
      const { name, plateNumber, driverId } = parsed.data
      const bus = await prisma.busTransport.create({
        data: {
          name,
          ...(plateNumber != null && plateNumber.trim() !== '' ? { plateNumber: plateNumber.trim() } : {}),
          ...(driverId != null ? { driver: { connect: { id: driverId } } } : {}),
        },
      })
      return successResponse({ bus })
    }

    if (action === 'createRoute') {
      const parsed = createRouteSchema.safeParse(body)
      if (!parsed.success) return errorResponse('Données invalides', 400)
      const { name, schoolId, startPointName, endPointName } = parsed.data
      const route = await prisma.transportRoute.create({
        data: {
          name,
          schoolId: schoolId ?? null,
          startPointName: startPointName ?? null,
          endPointName: endPointName ?? null,
        },
      })
      return successResponse({ route })
    }

    if (action === 'updateBusDriver') {
      const parsed = updateBusDriverSchema.safeParse(body)
      if (!parsed.success) return errorResponse('Données invalides', 400)
      const { transportId, driverId } = parsed.data
      await prisma.busTransport.findUniqueOrThrow({ where: { id: transportId } })
      if (driverId != null) {
        const driver = await prisma.admin.findFirst({
          where: { id: driverId, role: 'DRIVER', isActive: true },
          select: { id: true },
        })
        if (!driver) return errorResponse('Chauffeur introuvable ou compte inactif', 400)
        await prisma.busTransport.update({
          where: { id: transportId },
          data: { driver: { connect: { id: driverId } } },
        })
      } else {
        await prisma.busTransport.update({
          where: { id: transportId },
          data: { driver: { disconnect: true } },
        })
      }
      const bus = await prisma.busTransport.findUnique({
        where: { id: transportId },
        include: {
          driver: { select: { id: true, firstName: true, lastName: true, email: true } },
        },
      })
      return successResponse({ bus })
    }

    if (action === 'assignAcceptedGroup') {
      const routeId = Number(body.routeId)
      const transportGroup =
        body.transportGroup != null && body.transportGroup !== ''
          ? Number(body.transportGroup)
          : undefined
      if (!Number.isFinite(routeId) || routeId < 1) {
        return errorResponse('Ligne invalide', 400)
      }
      if (transportGroup == null || !Number.isFinite(transportGroup)) {
        return errorResponse('Groupe invalide', 400)
      }
      const result = await assignAcceptedToRoute({ routeId, transportGroup })
      return successResponse(result)
    }

    if (action === 'assignStudent') {
      const parsed = assignStudentSchema.safeParse(body)
      if (!parsed.success) return errorResponse('Données invalides', 400)
      const student = await prisma.student.findUnique({
        where: { id: parsed.data.studentId },
        select: { parentId: true },
      })
      if (!student) return errorResponse('Élève introuvable', 404)
      const rs = await prisma.routeStudent.upsert({
        where: {
          routeId_studentId: {
            routeId: parsed.data.routeId,
            studentId: parsed.data.studentId,
          },
        },
        create: {
          routeId: parsed.data.routeId,
          studentId: parsed.data.studentId,
          parentId: parsed.data.parentId ?? student.parentId,
          stopName: parsed.data.stopName,
          stopLat: parsed.data.stopLat,
          stopLng: parsed.data.stopLng,
        },
        update: {
          parentId: parsed.data.parentId ?? student.parentId,
          stopName: parsed.data.stopName,
          stopLat: parsed.data.stopLat,
          stopLng: parsed.data.stopLng,
        },
      })
      return successResponse({ routeStudent: rs })
    }

    if (action === 'removeRouteStudent') {
      const parsed = removeRouteStudentSchema.safeParse(body)
      if (!parsed.success) return errorResponse('Données invalides', 400)
      await prisma.routeStudent.delete({
        where: { id: parsed.data.routeStudentId },
      })
      return successResponse({ ok: true })
    }

    return errorResponse('Action inconnue', 400)
  } catch (e) {
    const msg = e instanceof Error ? e.message : 'Erreur'
    return errorResponse(msg, 500)
  }
}
