import { type NextRequest } from 'next/server'
import { z } from 'zod'
import { prisma } from '@/database/db'
import { successResponse, errorResponse } from '@/lib/api-response'
import { logger } from '@/lib/logger'
import { NIVEAUX, ANNEES_VALIDES, getNiveauForAnnee } from '@/lib/school-levels'
import { ENROLLMENT_STATUS } from '@/lib/enrollment/constants'
import { notifyAllAdmins } from '@/lib/notifications/admin-notifications'
import { storeFile } from '@/lib/storage'
import { randomUUID } from 'crypto'

const bodySchema = z.object({
  registrationType: z.enum(["school", "application"]).default("school"),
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

const MAX_DOCUMENT_BYTES = 8 * 1024 * 1024
const ALLOWED_DOCUMENT_TYPES = new Set([
  'application/pdf',
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/jpg',
])

function parseDateOfBirth(raw?: string): Date | null {
  if (!raw?.trim()) return null
  const d = new Date(raw)
  return Number.isNaN(d.getTime()) ? null : d
}

function optionalStr(v: FormDataEntryValue | null): string | undefined {
  if (typeof v !== 'string') return undefined
  const t = v.trim()
  return t || undefined
}

function safeFileName(name: string): string {
  return name
    .normalize('NFKD')
    .replace(/[^\w.\-]+/g, '_')
    .replace(/_+/g, '_')
    .slice(0, 80)
}

async function parseBody(req: NextRequest): Promise<{
  data: z.infer<typeof bodySchema>
  document: File | null
}> {
  const contentType = req.headers.get('content-type') || ''
  if (contentType.includes('multipart/form-data')) {
    const form = await req.formData()
    const raw = {
      registrationType: optionalStr(form.get('registrationType')) ?? 'school',
      firstName: optionalStr(form.get('firstName')) ?? '',
      lastName: optionalStr(form.get('lastName')) ?? '',
      email: optionalStr(form.get('email')) ?? '',
      phone: optionalStr(form.get('phone')),
      fatherName: optionalStr(form.get('fatherName')),
      motherName: optionalStr(form.get('motherName')),
      dateOfBirth: optionalStr(form.get('dateOfBirth')),
      placeOfBirth: optionalStr(form.get('placeOfBirth')),
      cin: optionalStr(form.get('cin')),
      address: optionalStr(form.get('address')),
      postalCode: optionalStr(form.get('postalCode')),
      city: optionalStr(form.get('city')),
      codeMassar: optionalStr(form.get('codeMassar')),
      filiere: optionalStr(form.get('filiere')) ?? '',
      annee: optionalStr(form.get('annee')) ?? '',
      tutorFullName: optionalStr(form.get('tutorFullName')),
      tutorPhone: optionalStr(form.get('tutorPhone')),
      tutorRelation: optionalStr(form.get('tutorRelation')),
      parentEmail: optionalStr(form.get('parentEmail')) ?? '',
      applicantMessage: optionalStr(form.get('applicantMessage')),
    }
    const parsed = bodySchema.safeParse(raw)
    if (!parsed.success) {
      throw Object.assign(new Error('VALIDATION'), { zod: true })
    }
    const file = form.get('document')
    return {
      data: parsed.data,
      document: file instanceof File && file.size > 0 ? file : null,
    }
  }

  const json = await req.json().catch(() => ({}))
  const parsed = bodySchema.safeParse(json)
  if (!parsed.success) {
    throw Object.assign(new Error('VALIDATION'), { zod: true })
  }
  return { data: parsed.data, document: null }
}

export async function POST(req: NextRequest) {
  try {
    let data: z.infer<typeof bodySchema>
    let document: File | null
    try {
      ;({ data, document } = await parseBody(req))
    } catch (err) {
      if (err instanceof Error && (err as { zod?: boolean }).zod) {
        return errorResponse('Veuillez vérifier les champs du formulaire.', 400)
      }
      throw err
    }

    const niveau = getNiveauForAnnee(data.annee)
    if (niveau !== data.filiere) {
      return errorResponse('La classe choisie ne correspond pas au niveau scolaire.', 400)
    }

    if (document) {
      if (document.size > MAX_DOCUMENT_BYTES) {
        return errorResponse('Le document ne doit pas dépasser 8 Mo.', 400)
      }
      const type = (document.type || '').toLowerCase()
      const ext = document.name.split('.').pop()?.toLowerCase()
      const okExt = ['pdf', 'jpg', 'jpeg', 'png', 'webp'].includes(ext || '')
      if (type && !ALLOWED_DOCUMENT_TYPES.has(type) && !okExt) {
        return errorResponse('Formats acceptés : PDF, JPG, PNG ou WEBP.', 400)
      }
      if (!type && !okExt) {
        return errorResponse('Formats acceptés : PDF, JPG, PNG ou WEBP.', 400)
      }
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
      return errorResponse(
        "Un compte existe déjà avec cet email. Connectez-vous ou contactez l'administration.",
        409,
      )
    }
    if (pendingRequest) {
      return errorResponse('Une demande est déjà en cours de traitement pour cet email.', 409)
    }

    let documentUrl: string | null = null
    let documentFileName: string | null = null

    if (document) {
      const ext = document.name.split('.').pop()?.toLowerCase() || 'bin'
      const base = safeFileName(document.name.replace(/\.[^.]+$/, '')) || 'document'
      const relativePath = `uploads/enrollment/${randomUUID()}-${base}.${ext}`
      const bytes = Buffer.from(await document.arrayBuffer())
      await storeFile(relativePath, bytes, { provider: 'local' })
      documentUrl = `/${relativePath}`
      documentFileName = document.name.slice(0, 200)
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
        documentUrl,
        documentFileName,
      },
    })

    // registrationType est validé (school | application) mais pas encore persisté :
    // StudentEnrollmentRequest n'a pas de colonne dédiée. Visible dans la notif admin.
    const registrationTypeLabel =
      data.registrationType === "application"
        ? "Inscription dans l’application"
        : "Inscription à l’école"

    await notifyAllAdmins({
      type: 'autre',
      title: "Nouvelle demande d'inscription",
      message: `${request.firstName} ${request.lastName} — ${request.annee} (${request.filiere}) · ${registrationTypeLabel}`,
      linkUrl: '/admin/inscriptions',
      entityType: 'StudentEnrollmentRequest',
      entityId: request.id,
    }).catch((err) => logger.error('[enrollment-request] notify admins', { error: err }))

    return successResponse(
      {
        id: request.id,
        message:
          "Votre demande a été enregistrée. L'administration vérifiera vos informations et vous contactera par email.",
      },
      201,
    )
  } catch (e) {
    logger.error('[public/enrollment-request] POST', { error: e })
    return errorResponse("Impossible d'enregistrer la demande pour le moment.", 500)
  }
}
