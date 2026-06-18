/**
 * Admin Student Detail API Route
 * 
 * GET: Get student by ID
 * PATCH: Update student
 * DELETE: Delete student
 */

import { type NextRequest } from "next/server"
import { requireAdmin } from "@/lib/admin-auth"
import { prisma } from "@/database/db"
import { successResponse, errorResponse } from "@/lib/api-response"
import { logger } from "@/lib/logger"
import { z } from "zod"
import bcrypt from "bcryptjs"
import { logDataAccess } from "@/lib/audit"
import { getRequestMetadata } from "@/lib/api/request-helpers"
import { NIVEAUX, ANNEES_VALIDES, getNiveauForAnnee } from "@/lib/school-levels"
import { parseStudentPhotoDataUrl } from "@/lib/student-photo"

const updateStudentSchema = z.object({
  firstName: z.string().min(1).optional(),
  lastName: z.string().min(1).optional(),
  email: z.string().email().optional(),
  password: z.string().min(6).optional(),
  fatherName: z.union([z.string().max(200), z.null()]).optional(),
  motherName: z.union([z.string().max(200), z.null()]).optional(),
  registrationNumber: z.union([z.string().max(120), z.null()]).optional(),
  codeMassar: z.union([z.string().max(50), z.null()]).optional(),
  cin: z.union([z.string().max(40), z.null()]).optional(),
  phone: z.union([z.string().max(80), z.null()]).optional(),
  address: z.union([z.string().max(2000), z.null()]).optional(),
  postalCode: z.union([z.string().max(32), z.null()]).optional(),
  city: z.union([z.string().max(120), z.null()]).optional(),
  tutorFullName: z.union([z.string().max(200), z.null()]).optional(),
  tutorPhone: z.union([z.string().max(80), z.null()]).optional(),
  tutorRelation: z.union([z.string().max(120), z.null()]).optional(),
  dateOfBirth: z.union([z.string().max(32), z.null()]).optional(),
  placeOfBirth: z.union([z.string().max(200), z.null()]).optional(),
  filiere: z.enum(NIVEAUX).optional(),
  annee: z.enum(ANNEES_VALIDES as [string, ...string[]]).optional(),
  classId: z.union([z.number().int().positive(), z.string().transform((s) => parseInt(s, 10)), z.null()]).optional(),
  financialStatus: z.enum(["PAID", "UNPAID"]).optional(),
  isLoginBlocked: z.boolean().optional(),
  loginBlockedMessage: z.string().max(500).optional().nullable(),
  /** Remplace la photo (data URL JPEG/PNG/WebP) */
  photoDataUrl: z.string().max(2_600_000).optional(),
  /** Supprime la photo enregistrée */
  photoClear: z.boolean().optional(),
})

function parseDateOfBirthPatch(value: string | null | undefined): Date | null | undefined {
  if (value === undefined) return undefined
  if (value === null) return null
  const s = value.trim()
  if (s === "") return null
  const d = new Date(s)
  if (Number.isNaN(d.getTime())) return undefined
  return d
}

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdmin()

    const { id: idParam } = await params
    const id = parseInt(idParam, 10)
    if (isNaN(id)) {
      return errorResponse('ID invalide', 400, 'INVALID_ID')
    }

    const student = await prisma.student.findUnique({
      where: { id },
      select: {
        id: true,
        firstName: true,
        lastName: true,
        email: true,
        fatherName: true,
        motherName: true,
        registrationNumber: true,
        codeMassar: true,
        cin: true,
        phone: true,
        address: true,
        postalCode: true,
        city: true,
        tutorFullName: true,
        tutorPhone: true,
        tutorRelation: true,
        dateOfBirth: true,
        placeOfBirth: true,
        filiere: true,
        annee: true,
        classId: true,
        financialStatus: true,
        isLoginBlocked: true,
        loginBlockedMessage: true,
        twoFactorEnabled: true,
        parentId: true,
        photoUrl: true,
        createdAt: true,
        updatedAt: true,
        classe: { select: { id: true, name: true, capacity: true, filiere: true, annee: true } },
        parent: {
          select: { id: true, email: true, firstName: true, lastName: true },
        },
        _count: {
          select: {
            attestations: true,
            messages: true,
            classAbsences: true,
          },
        },
      },
    })

    if (!student) {
      return errorResponse('Étudiant non trouvé', 404, 'STUDENT_NOT_FOUND')
    }

    const absenceUnjustified = await prisma.classAbsence.count({
      where: { studentId: id, justified: false },
    })

    return successResponse({
      student: {
        ...student,
        absenceUnjustifiedCount: absenceUnjustified,
      },
    })
  } catch (error) {
    logger.error('[admin/students/[id]] GET Error', {
      error: error instanceof Error ? error : new Error(String(error)),
    })
    return errorResponse('Erreur lors de la récupération de l\'étudiant', 500)
  }
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const admin = await requireAdmin()

    const { id: idParam } = await params
    const id = parseInt(idParam, 10)
    if (isNaN(id)) {
      return errorResponse('ID invalide', 400, 'INVALID_ID')
    }

    const body = await req.json()
    const validationResult = updateStudentSchema.safeParse(body)

    if (!validationResult.success) {
      const fields: Record<string, string[]> = {}
      validationResult.error.errors.forEach((err: { path: (string | number)[]; message: string }) => {
        const path = err.path.join('.')
        if (!fields[path]) fields[path] = []
        fields[path].push(err.message)
      })
      return errorResponse('Validation échouée', 400, 'VALIDATION_ERROR', fields)
    }

    const data = validationResult.data

    if (data.dateOfBirth !== undefined) {
      const parsed = parseDateOfBirthPatch(
        data.dateOfBirth === null ? null : String(data.dateOfBirth)
      )
      if (data.dateOfBirth !== null && String(data.dateOfBirth).trim() !== "" && parsed === undefined) {
        return errorResponse("Date de naissance invalide", 400, "INVALID_DATE")
      }
    }

    const trimOrNull = (v: string | null | undefined): string | null => {
      if (v === undefined || v === null) return null
      const t = v.trim()
      return t === "" ? null : t
    }

    // Check if student exists
    const existing = await prisma.student.findUnique({
      where: { id },
      select: {
        id: true,
        email: true,
        filiere: true,
        annee: true,
        classId: true,
        financialStatus: true,
        isLoginBlocked: true,
        loginBlockedMessage: true,
      },
    })

    if (!existing) {
      return errorResponse('Étudiant non trouvé', 404, 'STUDENT_NOT_FOUND')
    }

    // Check email uniqueness if email is being updated
    if (data.email && data.email !== existing.email) {
      const emailExists = await prisma.student.findUnique({
        where: { email: data.email },
      })
      if (emailExists) {
        return errorResponse('Un étudiant avec cet email existe déjà', 409, 'EMAIL_EXISTS')
      }
    }

    // Attribution automatique à une classe selon filière + année si classId non fourni ou null
    const effectiveFiliere = data.filiere ?? existing.filiere
    const effectiveAnnee = data.annee ?? existing.annee
    let resolvedClassId: number | null = null
    if (data.classId !== undefined) {
      resolvedClassId = data.classId === null ? null : Number(data.classId)
    } else if (effectiveFiliere && effectiveAnnee && existing.classId == null) {
      const candidates = await prisma.classe.findMany({
        where: { filiere: effectiveFiliere, annee: effectiveAnnee },
        include: { _count: { select: { students: true } } },
        orderBy: { name: 'asc' },
      })
      const withRoom = candidates.filter((c) => (c._count?.students ?? 0) < (c.capacity ?? 30))
      if (withRoom.length > 0) resolvedClassId = withRoom[0].id
    } else if (existing.classId != null) {
      resolvedClassId = existing.classId
    }

    // Si classId fourni: vérifier que la classe existe et n'est pas pleine
    if (resolvedClassId != null) {
      const classe = await prisma.classe.findUnique({ where: { id: resolvedClassId } })
      if (!classe) {
        return errorResponse('Classe introuvable', 400, 'CLASS_NOT_FOUND')
      }
      const count = await prisma.student.count({
        where: { classId: resolvedClassId, id: { not: id } },
      })
      if (count >= classe.capacity) {
        return errorResponse(`Cette classe est complète (${classe.capacity} étudiants maximum).`, 400, 'CLASS_FULL')
      }
    }

    // Hash password if provided
    const updateData: Record<string, unknown> = { ...data }
    if (data.fatherName !== undefined) {
      updateData.fatherName = trimOrNull(data.fatherName as string | null)
    }
    if (data.motherName !== undefined) {
      updateData.motherName = trimOrNull(data.motherName as string | null)
    }
    if (data.registrationNumber !== undefined) {
      updateData.registrationNumber = trimOrNull(data.registrationNumber as string | null)
    }
    if (data.codeMassar !== undefined) {
      updateData.codeMassar = trimOrNull(data.codeMassar as string | null)
    }
    if (data.cin !== undefined) {
      updateData.cin = trimOrNull(data.cin as string | null)
    }
    if (data.phone !== undefined) {
      updateData.phone = trimOrNull(data.phone as string | null)
    }
    if (data.address !== undefined) {
      updateData.address = trimOrNull(data.address as string | null)
    }
    if (data.postalCode !== undefined) {
      updateData.postalCode = trimOrNull(data.postalCode as string | null)
    }
    if (data.city !== undefined) {
      updateData.city = trimOrNull(data.city as string | null)
    }
    if (data.tutorFullName !== undefined) {
      updateData.tutorFullName = trimOrNull(data.tutorFullName as string | null)
    }
    if (data.tutorPhone !== undefined) {
      updateData.tutorPhone = trimOrNull(data.tutorPhone as string | null)
    }
    if (data.tutorRelation !== undefined) {
      updateData.tutorRelation = trimOrNull(data.tutorRelation as string | null)
    }
    if (data.placeOfBirth !== undefined) {
      updateData.placeOfBirth = trimOrNull(data.placeOfBirth as string | null)
    }
    if (data.dateOfBirth !== undefined) {
      updateData.dateOfBirth = parseDateOfBirthPatch(
        data.dateOfBirth === null ? null : String(data.dateOfBirth)
      )
    }
    const effectiveTargetAnnee = data.annee ?? existing.annee
    const normalizedLevel = getNiveauForAnnee(effectiveTargetAnnee)
    if (normalizedLevel) {
      updateData.filiere = normalizedLevel
    }
    if (data.password) {
      updateData.password = await bcrypt.hash(data.password, 10)
    }
    if (data.classId !== undefined) {
      updateData.classId = resolvedClassId
    } else if (resolvedClassId != null && existing.classId == null) {
      updateData.classId = resolvedClassId
    }

    delete updateData.photoDataUrl
    delete updateData.photoClear
    if (data.photoDataUrl !== undefined && String(data.photoDataUrl).trim()) {
      const parsedPhoto = parseStudentPhotoDataUrl(String(data.photoDataUrl).trim())
      if (parsedPhoto.ok === false) {
        return errorResponse(parsedPhoto.error, 400, "INVALID_PHOTO")
      }
      updateData.photoUrl = parsedPhoto.dataUrl
    } else if (data.photoClear === true) {
      updateData.photoUrl = null
    }

    // Update student
    const student = await prisma.student.update({
      where: { id },
      data: updateData,
      select: {
        id: true,
        firstName: true,
        lastName: true,
        email: true,
        fatherName: true,
        motherName: true,
        registrationNumber: true,
        codeMassar: true,
        cin: true,
        phone: true,
        address: true,
        postalCode: true,
        city: true,
        tutorFullName: true,
        tutorPhone: true,
        tutorRelation: true,
        dateOfBirth: true,
        placeOfBirth: true,
        filiere: true,
        annee: true,
        classId: true,
        financialStatus: true,
        isLoginBlocked: true,
        loginBlockedMessage: true,
        photoUrl: true,
        createdAt: true,
        updatedAt: true,
      },
    })

    logger.info('[admin/students/[id]] Student updated', { studentId: id })

    // If financial/access fields changed, notify student (best-effort)
    try {
      const prevFinancial = (existing as any).financialStatus as string | undefined
      const nextFinancial = (student as any).financialStatus as string | undefined
      const prevBlocked = (existing as any).isLoginBlocked as boolean | undefined
      const nextBlocked = (student as any).isLoginBlocked as boolean | undefined
      const nextMsg = ((student as any).loginBlockedMessage as string | null | undefined) ?? undefined

      // Financial status changed to UNPAID -> notify
      if (data.financialStatus && prevFinancial !== nextFinancial && nextFinancial === "UNPAID") {
        await prisma.studentNotification.create({
          data: {
            studentId: id,
            type: "finance",
            title: "Paiement requis",
            message: "Votre situation financière est en attente. Merci de régulariser votre paiement.",
            linkUrl: "/support",
            entityType: "FINANCE",
            entityId: id,
          },
        })
      }

      // Block toggled on -> notify with message
      if (data.isLoginBlocked !== undefined && prevBlocked !== nextBlocked && nextBlocked === true) {
        await prisma.studentNotification.create({
          data: {
            studentId: id,
            type: "finance",
            title: "Accès bloqué",
            message: nextMsg || "Accès bloqué. Veuillez régulariser votre situation financière.",
            linkUrl: "/support",
            entityType: "ACCESS_BLOCK",
            entityId: id,
          },
        })
      }
    } catch {
      // Ignore notification failures (do not block admin update)
    }

    // Log audit event
    const metadata = getRequestMetadata(req)
    
    // Log audit event
    logDataAccess(
      'ADMIN',
      admin.adminId,
      'STUDENT',
      'UPDATE',
      id,
      { email: student.email },
      metadata.ipAddress || undefined,
      metadata.userAgent || undefined,
      metadata.requestId
    ).catch((err: unknown) => {
      logger.error('[admin/students/[id]] Failed to log audit', { error: err })
    })

    return successResponse({ student })
  } catch (error) {
    logger.error('[admin/students/[id]] PATCH Error', {
      error: error instanceof Error ? error : new Error(String(error)),
    })
    return errorResponse('Erreur lors de la mise à jour de l\'étudiant', 500)
  }
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const admin = await requireAdmin()

    const { id: idParam } = await params
    const id = parseInt(idParam, 10)
    if (isNaN(id)) {
      return errorResponse('ID invalide', 400, 'INVALID_ID')
    }

    // Check if student exists
    const existing = await prisma.student.findUnique({
      where: { id },
      select: {
        id: true,
        email: true,
      },
    })

    if (!existing) {
      return errorResponse('Étudiant non trouvé', 404, 'STUDENT_NOT_FOUND')
    }

    // Log audit event before deletion (so we have the email)
    const metadata = getRequestMetadata(req)
    logDataAccess(
      'ADMIN',
      admin.adminId,
      'STUDENT',
      'DELETE',
      id,
      { email: existing.email },
      metadata.ipAddress || undefined,
      metadata.userAgent || undefined,
      metadata.requestId
    ).catch((err: unknown) => {
      logger.error('[admin/students/[id]] Failed to log audit', { error: err })
    })

    // Delete student (cascade will handle related records)
    await prisma.student.delete({
      where: { id },
    })

    logger.info('[admin/students/[id]] Student deleted', { studentId: id })

    return successResponse({ message: 'Étudiant supprimé avec succès' })
  } catch (error) {
    logger.error('[admin/students/[id]] DELETE Error', {
      error: error instanceof Error ? error : new Error(String(error)),
    })
    return errorResponse('Erreur lors de la suppression de l\'étudiant', 500)
  }
}
