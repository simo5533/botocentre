import { type NextRequest } from 'next/server'
import { z } from 'zod'
import { prisma } from '@/database/db'
import { successResponse, errorResponse } from '@/lib/api-response'
import { logger } from '@/lib/logger'
import { NIVEAUX, ANNEES_VALIDES, getNiveauForAnnee } from '@/lib/school-levels'
import { ENROLLMENT_STATUS } from '@/lib/enrollment/constants'
import { notifyAllAdmins } from '@/lib/notifications/admin-notifications'

const bodySchema = z.object({
  firstName: z.string().min(1).max(120),
  lastName: z.string().min(1).max(120),
  email: z.string().email().max(200),
  phone: z.string().max(80).optional(),
  fatherName: z.string().max(200).optional(),
  motherName: z.string().max(200).optional(),
  dateOfBirth: z.string().max(32).optional(),
  placeOfBirth: z.string().max(200).optional(),
  cin: z.string().max(40).optional(),
  address: z.string().max(2000).optional(),
  postalCode: z.string().max(32).optional(),
  city: z.string().max(120).optional(),
  codeMassar: z.string().max(50).optional(),
  filiere: z.enum(NIVEAUX),
  annee: z.enum(ANNEES_VALIDES as [string, ...string[]]),
  tutorFullName: z.string().max(200).optional(),
  tutorPhone: z.string().max(80).optional(),
  tutorRelation: z.string().max(120).optional(),
  parentEmail: z.string().email().max(200).optional().or(z.literal('')),
  applicantMessage: z.string().max(4000).optional(),
})

function parseDateOfBirth(raw?: string): Date | null {
  if (!raw?.trim()) return null
  const d = new Date(raw)
  return Number.isNaN(d.getTime()) ? null : d
}

export async function POST(req: NextRequest) {
  try {
    const json = await req.json().catch(() => ({}))
    const parsed = bodySchema.safeParse(json)
    if (!parsed.success) {
      return errorResponse('Veuillez vérifier les champs du formulaire.', 400)
    }

    const data = parsed.data
    const niveau = getNiveauForAnnee(data.annee)
    if (niveau !== data.filiere) {
      return errorResponse('La classe choisie ne correspond pas au niveau scolaire.', 400)
    }

    const email = data.email.trim().toLowerCase()

    const [existingStudent, pendingRequest] = await Promise.all([
      prisma.student.findUnique({ where: { email }, select: { id: true } }),
      prisma.studentEnrollmentRequest.findFirst({
        where: { email, status: ENROLLMENT_STATUS.PENDING },
        select: { id: true },
      }),
    ])

    if (existingStudent) {
      return errorResponse('Un compte existe déjà avec cet email. Connectez-vous ou contactez l\'administration.', 409)
    }
    if (pendingRequest) {
      return errorResponse('Une demande est déjà en cours de traitement pour cet email.', 409)
    }

    const request = await prisma.studentEnrollmentRequest.create({
      data: {
        firstName: data.firstName.trim(),
        lastName: data.lastName.trim(),
        email,
        phone: data.phone?.trim() || null,
        fatherName: data.fatherName?.trim() || null,
        motherName: data.motherName?.trim() || null,
        dateOfBirth: parseDateOfBirth(data.dateOfBirth),
        placeOfBirth: data.placeOfBirth?.trim() || null,
        cin: data.cin?.trim() || null,
        address: data.address?.trim() || null,
        postalCode: data.postalCode?.trim() || null,
        city: data.city?.trim() || null,
        codeMassar: data.codeMassar?.trim() || null,
        filiere: data.filiere,
        annee: data.annee,
        tutorFullName: data.tutorFullName?.trim() || null,
        tutorPhone: data.tutorPhone?.trim() || null,
        tutorRelation: data.tutorRelation?.trim() || null,
        parentEmail: data.parentEmail?.trim() ? data.parentEmail.trim().toLowerCase() : null,
        applicantMessage: data.applicantMessage?.trim() || null,
      },
    })

    await notifyAllAdmins({
      type: 'autre',
      title: 'Nouvelle demande d\'inscription',
      message: `${request.firstName} ${request.lastName} — ${request.annee} (${request.filiere})`,
      linkUrl: '/admin/inscriptions',
      entityType: 'StudentEnrollmentRequest',
      entityId: request.id,
    }).catch((err) => logger.error('[enrollment-request] notify admins', { error: err }))

    return successResponse(
      {
        id: request.id,
        message:
          'Votre demande a été enregistrée. L\'administration vérifiera vos informations et vous contactera par email.',
      },
      201
    )
  } catch (e) {
    logger.error('[public/enrollment-request] POST', { error: e })
    return errorResponse('Impossible d\'enregistrer la demande pour le moment.', 500)
  }
}
