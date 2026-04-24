/**
 * Admin Student Detail API Route
 * 
 * GET: Get student by ID
 * PATCH: Update student
 * DELETE: Delete student
 */

import { type NextRequest } from "next/server"
import { requireAdmin } from "@/lib/admin-auth"
import { prisma } from "@/lib/db"
import { successResponse, errorResponse } from "@/lib/api-response"
import { logger } from "@/lib/logger"
import { z } from "zod"
import bcrypt from "bcryptjs"
import { logDataAccess } from "@/lib/audit"
import { getRequestMetadata } from "@/lib/api/request-helpers"

const updateStudentSchema = z.object({
  firstName: z.string().min(1).optional(),
  lastName: z.string().min(1).optional(),
  email: z.string().email().optional(),
  password: z.string().min(6).optional(),
  filiere: z.string().min(1).optional(),
  annee: z.string().min(1).optional(),
})

export async function GET(
  _req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    await requireAdmin()

    const id = parseInt(params.id, 10)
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
        filiere: true,
        annee: true,
        createdAt: true,
        updatedAt: true,
        _count: {
          select: {
            attestations: true,
            messages: true,
          },
        },
      },
    })

    if (!student) {
      return errorResponse('Étudiant non trouvé', 404, 'STUDENT_NOT_FOUND')
    }

    return successResponse({ student })
  } catch (error) {
    logger.error('[admin/students/[id]] GET Error', {
      error: error instanceof Error ? error : new Error(String(error)),
    })
    return errorResponse('Erreur lors de la récupération de l\'étudiant', 500)
  }
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const admin = await requireAdmin()

    const id = parseInt(params.id, 10)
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

    // Check if student exists
    const existing = await prisma.student.findUnique({
      where: { id },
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

    // Hash password if provided
    const updateData: any = { ...data }
    if (data.password) {
      updateData.password = await bcrypt.hash(data.password, 10)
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
        filiere: true,
        annee: true,
        createdAt: true,
        updatedAt: true,
      },
    })

    logger.info('[admin/students/[id]] Student updated', { studentId: id })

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
  { params }: { params: { id: string } }
) {
  try {
    const admin = await requireAdmin()

    const id = parseInt(params.id, 10)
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
