/**
 * Admin Students API Route
 * 
 * GET: List students with pagination, search, sorting
 * POST: Create new student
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
import {
  PRISMA_MIGRATE_DEPLOY_HINT,
  prismaErrorIndicatesPendingMigration,
} from "@/lib/prisma-migrate-hint"
import { parseStudentPhotoDataUrl } from "@/lib/student-photo"

const createStudentSchema = z.object({
  firstName: z.string().min(1, "Le prénom est requis"),
  lastName: z.string().min(1, "Le nom est requis"),
  email: z.string().email("Email invalide"),
  password: z.string().min(6, "Le mot de passe doit contenir au moins 6 caractères"),
  fatherName: z.string().max(200).nullish(),
  motherName: z.string().max(200).nullish(),
  registrationNumber: z.string().max(120).nullish(),
  codeMassar: z.string().max(50).nullish(),
  cin: z.string().max(40).nullish(),
  phone: z.string().max(80).nullish(),
  address: z.string().max(2000).nullish(),
  postalCode: z.string().max(32).nullish(),
  city: z.string().max(120).nullish(),
  tutorFullName: z.string().max(200).nullish(),
  tutorPhone: z.string().max(80).nullish(),
  tutorRelation: z.string().max(120).nullish(),
  dateOfBirth: z.string().max(32).nullish(),
  placeOfBirth: z.string().max(200).nullish(),
  filiere: z.enum(NIVEAUX).optional(),
  annee: z.enum(ANNEES_VALIDES as [string, ...string[]], { message: "La classe est invalide" }),
  classId: z.union([z.number().int().positive(), z.string().transform((s) => parseInt(s, 10))]).optional().nullable(),
  parentEmail: z.string().optional(),
  parentPassword: z.string().optional(),
  /** Data URL image (JPEG/PNG/WebP), max ~1,5 Mo après décodage */
  photoDataUrl: z.string().max(2_600_000).optional(),
})

function parseDateOfBirthInput(value: string | null | undefined): Date | null | undefined {
  if (value === undefined) return undefined
  if (value === null || String(value).trim() === "") return null
  const d = new Date(String(value).trim())
  if (Number.isNaN(d.getTime())) return undefined
  return d
}

const listQuerySchema = z.object({
  page: z.string().optional().transform((val: string | undefined) => (val ? parseInt(val, 10) : 1)),
  pageSize: z.string().optional().transform((val: string | undefined) => (val ? parseInt(val, 10) : 10)),
  q: z.string().optional(),
  sort: z.string().optional(),
  order: z.enum(['asc', 'desc']).optional().default('desc'),
  filiere: z.string().optional(),
  annee: z.string().optional(),
  classId: z.string().optional().transform((val: string | undefined) => (val ? parseInt(val, 10) : undefined)),
  notInClass: z.string().optional().transform((val: string | undefined) => (val ? parseInt(val, 10) : undefined)),
})

export async function GET(req: NextRequest) {
  try {
    await requireAdmin()

    const { searchParams } = req.nextUrl
    const get = (key: string) => searchParams.get(key) ?? undefined
    const query = listQuerySchema.parse({
      page: get('page'),
      pageSize: get('pageSize'),
      q: get('q'),
      sort: get('sort'),
      order: get('order'),
      filiere: get('filiere'),
      annee: get('annee'),
      classId: get('classId'),
      notInClass: get('notInClass'),
    })

    const page = Math.max(1, query.page)
    const pageSize = Math.min(100, Math.max(1, query.pageSize))
    const skip = (page - 1) * pageSize

    // Build where clause (sans mode: 'insensitive' pour compatibilité SQLite)
    const where: Record<string, unknown> = {}
    if (query.q?.trim()) {
      const term = query.q.trim()
      where.OR = [
        { email: { contains: term } },
        { firstName: { contains: term } },
        { lastName: { contains: term } },
        { fatherName: { contains: term } },
        { registrationNumber: { contains: term } },
        { codeMassar: { contains: term } },
        { cin: { contains: term } },
        { phone: { contains: term } },
        { address: { contains: term } },
      ]
    }
    if (query.filiere?.trim()) {
      where.filiere = query.filiere.trim()
    }
    if (query.annee?.trim()) {
      where.annee = query.annee.trim()
    }
    if (query.classId != null) {
      where.classId = query.classId
    }
    let finalWhere: Record<string, unknown> = where
    if (query.notInClass != null) {
      finalWhere = {
        AND: [
          where,
          { OR: [{ classId: null }, { classId: { not: query.notInClass } }] },
        ],
      }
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
      prisma.student.count({ where: finalWhere }),
      prisma.student.findMany({
        where: finalWhere,
        orderBy,
        skip,
        take: pageSize,
        select: {
          id: true,
          firstName: true,
          lastName: true,
          email: true,
          fatherName: true,
          registrationNumber: true,
          codeMassar: true,
          cin: true,
          phone: true,
          address: true,
          postalCode: true,
          city: true,
          tutorFullName: true,
          tutorPhone: true,
          dateOfBirth: true,
          filiere: true,
          annee: true,
          classId: true,
          photoUrl: true,
          financialStatus: true,
          isLoginBlocked: true,
          loginBlockedMessage: true,
          createdAt: true,
          updatedAt: true,
          classe: {
            select: { id: true, name: true, capacity: true },
          },
        },
      }),
    ])

    // Calcul des absences par étudiant (total et non justifiées)
    const studentIds = (items as { id: number }[]).map((s) => s.id)
    const [absenceTotal, absenceUnjustified] = await Promise.all([
      studentIds.length > 0
        ? prisma.classAbsence.groupBy({
            by: ['studentId'],
            where: { studentId: { in: studentIds } },
            _count: { id: true },
          })
        : [],
      studentIds.length > 0
        ? prisma.classAbsence.groupBy({
            by: ['studentId'],
            where: { studentId: { in: studentIds }, justified: false },
            _count: { id: true },
          })
        : [],
    ])
    const totalByStudent: Record<number, number> = {}
    absenceTotal.forEach((r) => { totalByStudent[r.studentId] = r._count.id })
    const unjustifiedByStudent: Record<number, number> = {}
    absenceUnjustified.forEach((r) => { unjustifiedByStudent[r.studentId] = r._count.id })

    const itemsWithAbsences = (items as Record<string, unknown>[]).map((row) => {
      const { photoUrl, ...s } = row as { photoUrl?: string | null; id: number } & Record<string, unknown>
      return {
        ...s,
        hasPhoto: Boolean(photoUrl && String(photoUrl).trim().length > 0),
        absenceCount: totalByStudent[row.id as number] ?? 0,
        absenceUnjustifiedCount: unjustifiedByStudent[row.id as number] ?? 0,
      }
    })

    return successResponse({
      items: itemsWithAbsences,
      pagination: {
        page,
        pageSize,
        total,
        totalPages: Math.ceil(total / pageSize),
      },
    })
  } catch (error) {
    const err = error instanceof Error ? error : new Error(String(error))
    logger.error('[admin/students] GET Error', { error: err })
    const pending = prismaErrorIndicatesPendingMigration(error)
    const message = pending
      ? `La base de données n’a pas les colonnes ou tables attendues pour la liste des étudiants.${PRISMA_MIGRATE_DEPLOY_HINT}`
      : process.env.NODE_ENV === "development"
        ? `Erreur lors de la récupération des étudiants : ${err.message}`
        : "Erreur lors de la récupération des étudiants"
    return errorResponse(message, pending ? 503 : 500, pending ? "MIGRATION_REQUIRED" : undefined)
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

    let {
      firstName,
      lastName,
      email,
      password,
      filiere,
      annee,
      classId,
      parentEmail,
      parentPassword,
      fatherName,
      motherName,
      registrationNumber,
      codeMassar,
      cin,
      phone,
      address,
      postalCode,
      city,
      tutorFullName,
      tutorPhone,
      tutorRelation,
      dateOfBirth,
      placeOfBirth,
      photoDataUrl,
    } = validationResult.data

    let photoUrl: string | null = null
    if (photoDataUrl?.trim()) {
      const parsedPhoto = parseStudentPhotoDataUrl(photoDataUrl.trim())
      if (parsedPhoto.ok === false) {
        return errorResponse(parsedPhoto.error, 400, "INVALID_PHOTO")
      }
      photoUrl = parsedPhoto.dataUrl
    }

    const birthParsed = parseDateOfBirthInput(dateOfBirth ?? undefined)
    if (dateOfBirth != null && String(dateOfBirth).trim() !== "" && birthParsed === undefined) {
      return errorResponse("Date de naissance invalide", 400, "INVALID_DATE")
    }
    filiere = getNiveauForAnnee(annee) ?? filiere ?? "Primaire"

    // Attribution automatique à une classe selon filière + année si classId non fourni
    if (classId == null && filiere?.trim() && annee?.trim()) {
      const candidates = await prisma.classe.findMany({
        where: { filiere: filiere.trim(), annee: annee.trim() },
        include: { _count: { select: { students: true } } },
        orderBy: { name: 'asc' },
      })
      const withRoom = candidates.filter((c) => (c._count?.students ?? 0) < (c.capacity ?? 30))
      if (withRoom.length > 0) {
        classId = withRoom[0].id
      }
    }

    // Si classId fourni: vérifier que la classe existe et n'est pas pleine (limite capacity)
    if (classId != null) {
      const classe = await prisma.classe.findUnique({ where: { id: classId } })
      if (!classe) {
        return errorResponse('Classe introuvable', 400, 'CLASS_NOT_FOUND')
      }
      const count = await prisma.student.count({ where: { classId } })
      if (count >= classe.capacity) {
        return errorResponse(`Cette classe est complète (${classe.capacity} étudiants maximum).`, 400, 'CLASS_FULL')
      }
    }

    // Check if email already exists
    const existing = await prisma.student.findUnique({
      where: { email },
    })

    if (existing) {
      return errorResponse('Un étudiant avec cet email existe déjà', 409, 'EMAIL_EXISTS')
    }

    // Créer ou lier le parent si login + mot de passe fournis (valeurs explicites du body)
    const pe = (parentEmail ?? (body as Record<string, unknown>).parentEmail ?? "").toString().trim().toLowerCase()
    const pp = (parentPassword ?? (body as Record<string, unknown>).parentPassword ?? "").toString().trim()
    if (pe && pp.length > 0 && pp.length < 6) {
      return errorResponse("Le mot de passe parent doit contenir au moins 6 caractères", 400)
    }

    const hashedPassword = await bcrypt.hash(password, 10)

    const result = await prisma.$transaction(async (tx) => {
      let parentId: number | undefined
      if (pe && pp.length >= 6) {
        let parent = await tx.parent.findUnique({ where: { email: pe } })
        if (parent) {
          parentId = parent.id
        } else {
          const hashedParentPassword = await bcrypt.hash(pp, 10)
          parent = await tx.parent.create({
            data: { email: pe, password: hashedParentPassword },
          })
          parentId = parent.id
          logger.info('[admin/students] Parent created', { parentId: parent.id, email: pe })
        }
      }

      const student = await tx.student.create({
        data: {
          firstName,
          lastName,
          email,
          password: hashedPassword,
          filiere,
          annee,
          fatherName: fatherName?.trim() ? fatherName.trim() : null,
          motherName: motherName?.trim() ? motherName.trim() : null,
          registrationNumber: registrationNumber?.trim() ? registrationNumber.trim() : null,
          codeMassar: codeMassar?.trim() ? codeMassar.trim() : null,
          cin: cin?.trim() ? cin.trim() : null,
          phone: phone?.trim() ? phone.trim() : null,
          address: address?.trim() ? address.trim() : null,
          postalCode: postalCode?.trim() ? postalCode.trim() : null,
          city: city?.trim() ? city.trim() : null,
          tutorFullName: tutorFullName?.trim() ? tutorFullName.trim() : null,
          tutorPhone: tutorPhone?.trim() ? tutorPhone.trim() : null,
          tutorRelation: tutorRelation?.trim() ? tutorRelation.trim() : null,
          dateOfBirth: birthParsed ?? null,
          placeOfBirth: placeOfBirth?.trim() ? placeOfBirth.trim() : null,
          ...(classId != null && { classId }),
          ...(parentId != null && { parentId }),
          ...(photoUrl != null && { photoUrl }),
        },
        select: {
          id: true,
          firstName: true,
          lastName: true,
          email: true,
          fatherName: true,
          motherName: true,
          registrationNumber: true,
          photoUrl: true,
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
          createdAt: true,
          updatedAt: true,
        },
      })
      return { student }
    })

    const student = result.student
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
    const err = error instanceof Error ? error : new Error(String(error))
    logger.error('[admin/students] POST Error', { error: err })
    const msg = err.message || ''
    if (msg.includes('parents') || msg.includes('Parent') || msg.includes('prisma.parent')) {
      return errorResponse('Impossible de créer le compte parent. Vérifiez que les migrations Prisma sont appliquées (npx prisma migrate dev).', 503)
    }
    return errorResponse('Erreur lors de la création de l\'étudiant', 500)
  }
}
