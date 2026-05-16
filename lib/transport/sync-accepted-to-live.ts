import { prisma } from '@/database/db'
import { getCurrentSchoolYear } from '@/lib/school-year'

export type AcceptedTransportStudent = {
  studentId: number
  firstName: string
  lastName: string
  email: string
  address: string
  transportGroup: number | null
  parentId: number | null
}

/** Élèves avec transport accepté pour l'année en cours. */
export async function getAcceptedTransportStudents(schoolYear?: string): Promise<{
  schoolYear: string
  students: AcceptedTransportStudent[]
}> {
  const year = schoolYear ?? (await getCurrentSchoolYear(prisma))
  const choices = await prisma.studentTransportHebergementChoice.findMany({
    where: { schoolYear: year, wantsTransport: true, transportAccepted: true },
    orderBy: [{ transportGroup: 'asc' }, { id: 'asc' }],
    include: {
      student: {
        select: {
          id: true,
          firstName: true,
          lastName: true,
          email: true,
          address: true,
          parentId: true,
        },
      },
    },
  })

  const students = choices.map((c) => {
    const addr = (c.address ?? '').trim() || (c.student.address ?? '').trim()
    return {
      studentId: c.student.id,
      firstName: c.student.firstName,
      lastName: c.student.lastName,
      email: c.student.email,
      address: addr,
      transportGroup: c.transportGroup,
      parentId: c.student.parentId,
    }
  })

  return { schoolYear: year, students }
}

/** Affecte les élèves acceptés (optionnellement un groupe) à une ligne transport live. */
export async function assignAcceptedToRoute(params: {
  routeId: number
  transportGroup?: number | null
  schoolYear?: string
}): Promise<{ assigned: number; skipped: number }> {
  const route = await prisma.transportRoute.findFirst({
    where: { id: params.routeId, isActive: true },
  })
  if (!route) throw new Error('Ligne introuvable ou inactive')

  const { students } = await getAcceptedTransportStudents(params.schoolYear)
  let targets = students
  if (params.transportGroup != null) {
    targets = students.filter((s) => s.transportGroup === params.transportGroup)
  }
  if (targets.length === 0) throw new Error('Aucun élève accepté pour ce groupe')

  let assigned = 0
  let skipped = 0
  for (const s of targets) {
    const existing = await prisma.routeStudent.findUnique({
      where: { routeId_studentId: { routeId: params.routeId, studentId: s.studentId } },
    })
    await prisma.routeStudent.upsert({
      where: { routeId_studentId: { routeId: params.routeId, studentId: s.studentId } },
      create: {
        routeId: params.routeId,
        studentId: s.studentId,
        parentId: s.parentId,
        stopName: s.address || null,
      },
      update: {
        parentId: s.parentId,
        stopName: s.address || null,
      },
    })
    if (existing) skipped++
    else assigned++
  }

  return { assigned, skipped }
}

/** Carte studentId → ligne live (première inscription trouvée). */
export async function getLiveRouteByStudentIds(
  studentIds: number[]
): Promise<Map<number, { routeId: number; routeName: string }>> {
  const map = new Map<number, { routeId: number; routeName: string }>()
  if (studentIds.length === 0) return map

  const rows = await prisma.routeStudent.findMany({
    where: { studentId: { in: studentIds } },
    select: {
      studentId: true,
      route: { select: { id: true, name: true } },
    },
  })
  for (const r of rows) {
    if (!map.has(r.studentId)) {
      map.set(r.studentId, { routeId: r.route.id, routeName: r.route.name })
    }
  }
  return map
}
