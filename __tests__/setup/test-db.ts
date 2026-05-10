/**
 * Test Database Setup
 * 
 * Provides isolated database for integration tests
 * Utilise PostgreSQL (même schéma que la prod). Démarrer Postgres (docker compose) ou définir DATABASE_URL.
 */

import { PrismaClient } from '@prisma/client'
import { execSync } from 'child_process'

const prisma = new PrismaClient()

/**
 * Reset database before each test
 */
export async function resetDatabase(): Promise<void> {
  // Delete all records in reverse order of dependencies
  await (prisma as any).auditLog?.deleteMany().catch(() => {})
  await prisma.knowledgeChunk.deleteMany()
  await prisma.knowledgeDocument.deleteMany()
  await prisma.chatMessage.deleteMany()
  await prisma.attestationRequest.deleteMany()
  await prisma.student.deleteMany()
  await prisma.admin.deleteMany()
}

/**
 * Seed test data
 */
export async function seedTestData(): Promise<{ admin: any; student: any }> {
  // Create test admin
  const admin = await prisma.admin.upsert({
    where: { email: 'test-admin@test.com' },
    update: {},
    create: {
      email: 'test-admin@test.com',
      password: '$2a$10$testhashedpassword', // bcrypt hash of 'testpassword'
      role: 'ADMIN',
      firstName: 'Test',
      lastName: 'Admin',
      isActive: true,
    },
  })

  // Create test student
  const student = await prisma.student.upsert({
    where: { email: 'test-student@test.com' },
    update: {},
    create: {
      email: 'test-student@test.com',
      password: '$2a$10$testhashedpassword', // bcrypt hash of 'testpassword'
      firstName: 'Test',
      lastName: 'Student',
      filiere: 'Informatique',
      annee: '3ème Année',
    },
  })

  return { admin, student }
}

/**
 * Clean up after tests
 */
export async function cleanupDatabase(): Promise<void> {
  await resetDatabase()
  await prisma.$disconnect()
}

/**
 * Setup test database (run migrations if needed)
 */
export async function setupTestDatabase(): Promise<void> {
  try {
    // Check if we can connect
    await prisma.$connect()
    
    // Run migrations if needed (for CI/CD)
    if (process.env.CI) {
      const env = { ...process.env }
      if (!(env.DATABASE_DIRECT_URL || '').trim() && (env.DATABASE_URL || '').trim()) {
        env.DATABASE_DIRECT_URL = env.DATABASE_URL
      }
      execSync('npx prisma migrate deploy', { stdio: 'inherit', env })
    }
  } catch (error) {
    console.error('Failed to setup test database:', error)
    throw error
  }
}

export { prisma as testPrisma }

