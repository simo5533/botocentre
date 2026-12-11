import { NextRequest } from 'next/server'
import { requireParent } from '@/lib/parent-auth'
import { prisma } from '@/database/db'
import { getStudentCentreDossier } from '@/lib/centre/student-dossier'
import { successResponse, errorResponse } from '@/lib/api-response'
export async function GET(req: NextRequest) {
  try {
    const auth = await requireParent(req)
    const studentId = Number(req.nextUrl.searchParams.get('studentId'))
    if (!Number.isInteger(studentId) || studentId < 1)
      return errorResponse('Choisissez un enfant', 400)
    const own = await prisma.student.findFirst({
      where: { id: studentId, parentId: auth.parentId },
      select: { id: true },
    })
    if (!own) return errorResponse('Dossier introuvable', 404)
    return successResponse(await getStudentCentreDossier(studentId))
  } catch {
    return errorResponse('Impossible de charger le dossier de votre enfant', 500)
  }
}
