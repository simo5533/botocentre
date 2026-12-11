import { NextRequest } from 'next/server'
import { z } from 'zod'
import { requireAdmin } from '@/lib/admin-auth'
import { prisma } from '@/database/db'
import { successResponse, errorResponse } from '@/lib/api-response'
import { getCurrentSchoolYear } from '@/lib/school-year'
import { updateSubjectEnrollment, SubjectRuleError } from '@/lib/subjects/enrollment'

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    await requireAdmin()
    const group = await prisma.classe.findUnique({ where: { id: Number((await params).id) } })
    if (!group?.subjectId) return successResponse({ items: [] })
    const schoolYear = await getCurrentSchoolYear(prisma)
    const rows = await prisma.studentSubjectEnrollment.findMany({
      where: {
        subjectId: group.subjectId,
        schoolYear,
        status: 'ACTIVE',
        classId: null,
        student: { annee: group.annee ?? undefined },
      },
      include: { student: true },
    })
    return successResponse({
      items: rows.map(e => ({
        id: e.student.id,
        firstName: e.student.firstName,
        lastName: e.student.lastName,
        annee: e.student.annee,
        filiere: e.student.filiere,
        email: e.student.email,
      })),
    })
  } catch {
    return errorResponse('Impossible de charger les élèves en attente', 500)
  }
}
export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    await requireAdmin()
    const body = z
      .object({ studentId: z.number().int().positive(), remove: z.boolean().optional() })
      .parse(await req.json())
    const id = Number((await params).id)
    const group = await prisma.classe.findUnique({ where: { id } })
    if (!group?.subjectId)
      return errorResponse('Inscrivez cet élève à une matière et choisissez un groupe dédié.', 400)
    const schoolYear = await getCurrentSchoolYear(prisma)
    const enrollment = await prisma.studentSubjectEnrollment.findUnique({
      where: {
        studentId_subjectId_schoolYear: {
          studentId: body.studentId,
          subjectId: group.subjectId,
          schoolYear,
        },
      },
    })
    if (!enrollment || enrollment.status !== 'ACTIVE')
      return errorResponse("Inscrivez d'abord cet élève à la matière depuis le catalogue.", 400)
    if (body.remove && enrollment.classId !== id)
      return errorResponse("L'élève n'appartient pas à ce groupe", 400)
    return successResponse(
      await updateSubjectEnrollment(enrollment.id, { classId: body.remove ? null : id })
    )
  } catch (error) {
    return errorResponse(
      error instanceof SubjectRuleError ? error.message : 'Affectation impossible',
      400
    )
  }
}
