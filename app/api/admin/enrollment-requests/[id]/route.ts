import { type NextRequest } from 'next/server'
import { z } from 'zod'
import bcrypt from 'bcryptjs'
import { requireAdmin } from '@/lib/admin-auth'
import { prisma } from '@/database/db'
import { successResponse, errorResponse } from '@/lib/api-response'
import { logger } from '@/lib/logger'
import { ENROLLMENT_STATUS } from '@/lib/enrollment/constants'
import { getNiveauForAnnee } from '@/lib/school-levels'
import { occupiedSeats, occupiedSeatsByClass } from '@/lib/subjects/groups'

const rejectSchema = z.object({
  action: z.literal('reject'),
  rejectionReason: z.string().min(1).max(2000),
})

const approveSchema = z.object({
  action: z.literal('approve'),
  password: z.string().min(6).max(200),
  classId: z.number().int().positive().optional().nullable(),
})

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const admin = await requireAdmin()
    const id = parseInt((await params).id, 10)
    if (!Number.isFinite(id)) return errorResponse('ID invalide', 400)

    const body = await req.json()
    const action = body?.action as string

    const enrollment = await prisma.studentEnrollmentRequest.findUnique({
      where: { id },
    })
    if (!enrollment) return errorResponse('Demande introuvable', 404)
    if (enrollment.status !== ENROLLMENT_STATUS.PENDING) {
      return errorResponse('Cette demande a déjà été traitée.', 400)
    }

    if (action === 'reject') {
      const parsed = rejectSchema.safeParse(body)
      if (!parsed.success) return errorResponse('Motif de refus requis', 400)
      const updated = await prisma.studentEnrollmentRequest.update({
        where: { id },
        data: {
          status: ENROLLMENT_STATUS.REJECTED,
          rejectionReason: parsed.data.rejectionReason.trim(),
          reviewedByAdminId: admin.adminId,
          reviewedAt: new Date(),
        },
      })
      return successResponse({ request: updated })
    }

    if (action === 'approve') {
      const parsed = approveSchema.safeParse(body)
      if (!parsed.success) {
        return errorResponse('Mot de passe initial requis (min. 6 caractères).', 400)
      }

      const email = enrollment.email.trim().toLowerCase()
      const existing = await prisma.student.findUnique({ where: { email } })
      if (existing) {
        return errorResponse('Un compte étudiant existe déjà avec cet email.', 409)
      }

      const filiere = getNiveauForAnnee(enrollment.annee) ?? enrollment.filiere
      let classId = parsed.data.classId ?? null

      if (classId == null && filiere && enrollment.annee) {
        const candidates = await prisma.classe.findMany({
          where: { filiere, annee: enrollment.annee },
          orderBy: { name: 'asc' },
        })
        const occupied = await occupiedSeatsByClass(candidates.map((c) => c.id))
        const withRoom = candidates.find((c) => (occupied.get(c.id) ?? 0) < (c.capacity ?? 30))
        if (withRoom) classId = withRoom.id
      }

      if (classId != null) {
        const classe = await prisma.classe.findUnique({ where: { id: classId } })
        if (!classe) return errorResponse('Groupe introuvable', 400)
        const count = await occupiedSeats(classId)
        if (count >= classe.capacity) {
          return errorResponse('Ce groupe est complet.', 400)
        }
      }

      const hashedPassword = await bcrypt.hash(parsed.data.password, 10)

      const result = await prisma.$transaction(async (tx) => {
        let parentId: number | undefined
        const pe = enrollment.parentEmail?.trim().toLowerCase()
        if (pe) {
          let parent = await tx.parent.findUnique({ where: { email: pe } })
          if (!parent) {
            const tempPass = await bcrypt.hash(`Parent${Date.now().toString(36)}`, 10)
            parent = await tx.parent.create({
              data: { email: pe, password: tempPass },
            })
          }
          parentId = parent.id
        }

        const student = await tx.student.create({
          data: {
            firstName: enrollment.firstName,
            lastName: enrollment.lastName,
            email,
            password: hashedPassword,
            filiere,
            annee: enrollment.annee,
            fatherName: enrollment.fatherName,
            motherName: enrollment.motherName,
            phone: enrollment.phone,
            address: enrollment.address,
            postalCode: enrollment.postalCode,
            city: enrollment.city,
            cin: enrollment.cin,
            tutorFullName: enrollment.tutorFullName,
            tutorPhone: enrollment.tutorPhone,
            tutorRelation: enrollment.tutorRelation,
            dateOfBirth: enrollment.dateOfBirth,
            placeOfBirth: enrollment.placeOfBirth,
            codeMassar: enrollment.codeMassar,
            registrationNumber: enrollment.codeMassar,
            ...(classId != null && { classId }),
            ...(parentId != null && { parentId }),
          },
        })

        const updatedRequest = await tx.studentEnrollmentRequest.update({
          where: { id },
          data: {
            status: ENROLLMENT_STATUS.APPROVED,
            reviewedByAdminId: admin.adminId,
            reviewedAt: new Date(),
            createdStudentId: student.id,
            rejectionReason: null,
          },
        })

        return { student, updatedRequest }
      })

      logger.info('[enrollment] approved', {
        enrollmentRequestId: id,
        studentId: result.student.id,
        adminId: admin.adminId,
      })

      return successResponse({
        request: result.updatedRequest,
        student: { id: result.student.id, email: result.student.email },
      })
    }

    return errorResponse('Action inconnue', 400)
  } catch (e) {
    logger.error('[admin/enrollment-requests] PATCH', { error: e })
    const msg = e instanceof Error ? e.message : 'Erreur'
    return errorResponse(msg, 500)
  }
}
