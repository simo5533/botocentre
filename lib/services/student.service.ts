import { archiveStudent } from "@/lib/centre/archive-student"
import { requireAdmin } from "@/lib/admin-auth"
/**
 * Student Service
 * 
 * Business logic for student operations
 * Separates business logic from API routes
 */

import { prisma } from '../db'
import { getCached, setCached } from '../redis'
import { logger } from '../logger'
import type { Student } from '@prisma/client'

const CACHE_TTL = 300 // 5 minutes
const CACHE_PREFIX = 'student:'

export interface ListStudentsOptions {
  page?: number
  limit?: number
  search?: string
  filiere?: string
  annee?: string
}

export interface ListStudentsResult {
  students: Student[]
  total: number
  page: number
  limit: number
  totalPages: number
}

/**
 * Get student by ID with optional caching
 */
export async function getStudentById(id: number, useCache = true): Promise<Student | null> {
  const cacheKey = `${CACHE_PREFIX}${id}`

  if (useCache) {
    const cached = await getCached<Student>(cacheKey)
    if (cached) {
      return cached
    }
  }

  const student = await prisma.student.findUnique({
    where: { id },
  })

  if (student && useCache) {
    await setCached(cacheKey, student, CACHE_TTL).catch((err) => {
      logger.debug('Failed to cache student', { error: err, studentId: id })
    })
  }

  return student
}

/**
 * List students with pagination and filtering
 * Results are cached for read-heavy operations
 */
export async function listStudents(options: ListStudentsOptions = {}): Promise<ListStudentsResult> {
  const { page = 1, limit = 20, search, filiere, annee } = options
  const skip = (page - 1) * limit

  // Build cache key from options
  const cacheKey = `students:list:${JSON.stringify({ page, limit, search, filiere, annee })}`

  // Try cache first (only for read operations, no search/filter complexity)
  if (!search && !filiere && !annee) {
    const cached = await getCached<ListStudentsResult>(cacheKey)
    if (cached) {
      return cached
    }
  }

  // Build where clause
  const where: any = {}
  if (search) {
    where.OR = [
      { firstName: { contains: search, mode: 'insensitive' } },
      { lastName: { contains: search, mode: 'insensitive' } },
      { email: { contains: search, mode: 'insensitive' } },
    ]
  }
  if (filiere) {
    where.filiere = filiere
  }
  if (annee) {
    where.annee = annee
  }

  // Fetch data
  const [students, total] = await Promise.all([
    prisma.student.findMany({
      where,
      skip,
      take: limit,
      orderBy: { createdAt: 'desc' },
    }),
    prisma.student.count({ where }),
  ])

  const result: ListStudentsResult = {
    students,
    total,
    page,
    limit,
    totalPages: Math.ceil(total / limit),
  }

  // Cache result if no complex filters (to avoid cache explosion)
  if (!search && !filiere && !annee) {
    await setCached(cacheKey, result, CACHE_TTL).catch((err) => {
      logger.debug('Failed to cache student list', { error: err })
    })
  }

  return result
}

/**
 * Create a new student
 * Invalidates student list cache
 */
export async function createStudent(data: {
  email: string
  password: string
  firstName: string
  lastName: string
  filiere: string
  annee: string
}): Promise<Student> {
  const student = await prisma.student.create({
    data,
  })

  // Invalidate list cache (pattern-based invalidation would be better, but simple approach for now)
  await invalidateStudentListCache()

  return student
}

/**
 * Update a student
 * Invalidates student cache and list cache
 */
export async function updateStudent(id: number, data: Partial<Student>): Promise<Student> {
  const student = await prisma.student.update({
    where: { id },
    data,
  })

  // Invalidate caches
  await Promise.all([
    invalidateStudentCache(id),
    invalidateStudentListCache(),
  ])

  return student
}

/**
 * Delete a student
 * Invalidates student cache and list cache
 */
export async function deleteStudent(id: number): Promise<void> {
  const admin = await requireAdmin()
  await archiveStudent(id, admin.adminId)

  // Invalidate caches
  await Promise.all([
    invalidateStudentCache(id),
    invalidateStudentListCache(),
  ])
}

/**
 * Invalidate student cache by ID
 */
async function invalidateStudentCache(id: number): Promise<void> {
  const cacheKey = `${CACHE_PREFIX}${id}`
  // Note: Redis delete would be better, but our current interface uses TTL expiration
  // This is acceptable as cache will expire naturally
  await setCached(cacheKey, null, 1).catch(() => {
    // Ignore errors on cache invalidation
  })
}

/**
 * Invalidate student list cache
 * In production, use pattern-based deletion (Redis SCAN + DEL)
 */
async function invalidateStudentListCache(): Promise<void> {
  // For now, we rely on TTL expiration
  // In production, implement pattern-based cache invalidation
  logger.debug('Student list cache invalidation requested (will expire naturally)')
}

