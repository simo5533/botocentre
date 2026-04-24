/**
 * Admin Students API Route
 * 
 * GET: List students with pagination, search, sorting
 * POST: Create new student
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

const createStudentSchema = z.object({
  firstName: z.string().min(1, "Le prénom est requis"),
  lastName: z.string().min(1, "Le nom est requis"),
  email: z.string().email("Email invalide"),
  password: z.string().min(6, "Le mot de passe doit contenir au moins 6 caractères"),
  filiere: z.string().min(1, "La filière est requise"),
  annee: z.string().min(1, "L'année est requise"),
})

const listQuerySchema = z.object({
  page: z.string().optional().transform((val: string | undefined) => (val ? parseInt(val, 10) : 1)),
  pageSize: z.string().optional().transform((val: string | undefined) => (val ? parseInt(val, 10) : 10)),
  q: z.string().optional(),
  sort: z.string().optional(),
  order: z.enum(['asc', 'desc']).optional().default('desc'),
})

export async function GET(req: NextRequest) {
  try {
    await requireAdmin()

    const { searchParams } = req.nextUrl
    const query = listQuerySchema.parse({
      page: searchParams.get('page'),
      pageSize: searchParams.get('pageSize'),
      q: searchParams.get('q'),
      sort: searchParams.get('sort'),
      order: searchParams.get('order'),
    })

    const page = Math.max(1, query.page)
    const pageSize = Math.min(100, Math.max(1, query.pageSize))
    const skip = (page - 1) * pageSize

    // Build where clause
    const where: any = {}
    if (query.q) {
      where.OR = [
        { email: { contains: query.q, mode: 'insensitive' } },
        { firstName: { contains: query.q, mode: 'insensitive' } },
        { lastName: { contains: query.q, mode: 'insensitive' } },
      ]
    }

    // Build orderBy
    const orderBy: any = {}
    if (query.sort) {
      const allowedSorts = ['email', 'firstName', 'lastName', 'createdAt', 'filiere', 'annee']
      if (allowedSorts.includes(query.sort)) {
        orderBy[query.sort] = query.order
      }
    } else {
      orderBy.createdAt = 'desc'
    }

    // Get total count and items
    const [total, items] = await Promise.all([
      prisma.student.count({ where }),
      prisma.student.findMany({
        where,
        orderBy,
        skip,
        take: pageSize,
        select: {
          id: true,
          firstName: true,
          lastName: true,
          email: true,
          filiere: true,
          annee: true,
          createdAt: true,
          updatedAt: true,
          // Exclude password
        },
      }),
    ])

    return successResponse({
      items,
      pagination: {
        page,
        pageSize,
        total,
        totalPages: Math.ceil(total / pageSize),
      },
    })
  } catch (error) {
    logger.error('[admin/students] GET Error', {
      error: error instanceof Error ? error : new Error(String(error)),
    })
    return errorResponse('Erreur lors de la récupération des étudiants', 500)
  }
}

export async function POST(req: NextRequest) {
  try {
    const admin = await requireAdmin()

    const body = await req.json()
    const validationResult = createStudentSchema.safeParse(body)

    if (!validationResult.success) {
      const fields: Record<string, string[]> = {}
      validationResult.error.errors.forEach((err: { path: (string | number)[]; message: string }) => {
        const path = err.path.join('.')
        if (!fields[path]) fields[path] = []
        fields[path].push(err.message)
      })
      return errorResponse('Validation échouée', 400, 'VALIDATION_ERROR', fields)
    }

    const { firstName, lastName, email, password, filiere, annee } = validationResult.data

    // Check if email already exists
    const existing = await prisma.student.findUnique({
      where: { email },
    })

    if (existing) {
      return errorResponse('Un étudiant avec cet email existe déjà', 409, 'EMAIL_EXISTS')
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10)

    // Create student
    const student = await prisma.student.create({
      data: {
        firstName,
        lastName,
        email,
        password: hashedPassword,
        filiere,
        annee,
      },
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

    logger.info('[admin/students] Student created', { studentId: student.id, email })

    // Log audit event
    const metadata = getRequestMetadata(req)
    
    // Log audit event
    logDataAccess(
      'ADMIN',
      admin.adminId,
      'STUDENT',
      'CREATE',
      student.id,
      { email: student.email },
      metadata.ipAddress || undefined,
      metadata.userAgent || undefined,
      metadata.requestId
    ).catch((err: unknown) => {
      logger.error('[admin/students] Failed to log audit', { error: err })
    })

    return successResponse({ student }, 201)
  } catch (error) {
    logger.error('[admin/students] POST Error', {
      error: error instanceof Error ? error : new Error(String(error)),
    })
    return errorResponse('Erreur lors de la création de l\'étudiant', 500)
  }
}
