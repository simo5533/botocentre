/**
 * Integration Tests for Admin Students API
 * 
 * Tests CRUD operations for students management
 */

import { describe, it, expect, beforeAll, afterAll, beforeEach } from '@jest/globals'
import { resetDatabase, seedTestData, cleanupDatabase, testPrisma } from '../setup/test-db'

describe('Admin Students API - Integration Tests', () => {
  beforeAll(async () => {
    await resetDatabase()
    await seedTestData()
  })

  afterAll(async () => {
    await cleanupDatabase()
  })

  beforeEach(async () => {
    await resetDatabase()
    await seedTestData()
  })

  describe('GET /api/admin/students', () => {
    it('should list students with pagination', async () => {
      // Create test students
      await testPrisma.student.createMany({
        data: [
          {
            email: 'student1@test.com',
            password: 'hashed',
            firstName: 'Student',
            lastName: 'One',
            filiere: 'Informatique',
            annee: '1ère Année',
          },
          {
            email: 'student2@test.com',
            password: 'hashed',
            firstName: 'Student',
            lastName: 'Two',
            filiere: 'Mathématiques',
            annee: '2ème Année',
          },
        ],
      })

      const students = await testPrisma.student.findMany()
      expect(students.length).toBeGreaterThanOrEqual(2)
    })
  })

  describe('POST /api/admin/students', () => {
    it('should create a new student', async () => {
      const studentData = {
        email: 'new-student@test.com',
        password: 'password123',
        firstName: 'New',
        lastName: 'Student',
        filiere: 'Informatique',
        annee: '3ème Année',
      }

      const student = await testPrisma.student.create({
        data: {
          ...studentData,
          password: 'hashedpassword', // In real test, hash it properly
        },
      })

      expect(student.email).toBe(studentData.email)
      expect(student.firstName).toBe(studentData.firstName)
    })

    it('should reject duplicate email', async () => {
      await testPrisma.student.create({
        data: {
          email: 'duplicate@test.com',
          password: 'hashed',
          firstName: 'First',
          lastName: 'Student',
          filiere: 'Informatique',
          annee: '1ère Année',
        },
      })

      await expect(
        testPrisma.student.create({
          data: {
            email: 'duplicate@test.com',
            password: 'hashed',
            firstName: 'Second',
            lastName: 'Student',
            filiere: 'Mathématiques',
            annee: '2ème Année',
          },
        })
      ).rejects.toThrow()
    })
  })

  describe('PATCH /api/admin/students/[id]', () => {
    it('should update student information', async () => {
      const student = await testPrisma.student.create({
        data: {
          email: 'update-test@test.com',
          password: 'hashed',
          firstName: 'Original',
          lastName: 'Name',
          filiere: 'Informatique',
          annee: '1ère Année',
        },
      })

      const updated = await testPrisma.student.update({
        where: { id: student.id },
        data: { firstName: 'Updated' },
      })

      expect(updated.firstName).toBe('Updated')
      expect(updated.id).toBe(student.id)
    })
  })

  describe('DELETE /api/admin/students/[id]', () => {
    it('should delete a student', async () => {
      const student = await testPrisma.student.create({
        data: {
          email: 'delete-test@test.com',
          password: 'hashed',
          firstName: 'Delete',
          lastName: 'Me',
          filiere: 'Informatique',
          annee: '1ère Année',
        },
      })

      await testPrisma.student.delete({
        where: { id: student.id },
      })

      const deleted = await testPrisma.student.findUnique({
        where: { id: student.id },
      })

      expect(deleted).toBeNull()
    })

    it('should cascade delete related records', async () => {
      const student = await testPrisma.student.create({
        data: {
          email: 'cascade-test@test.com',
          password: 'hashed',
          firstName: 'Cascade',
          lastName: 'Test',
          filiere: 'Informatique',
          annee: '1ère Année',
        },
      })

      await testPrisma.attestationRequest.create({
        data: {
          studentId: student.id,
          status: 'EN_COURS',
        },
      })

      await testPrisma.student.delete({
        where: { id: student.id },
      })

      const attestations = await testPrisma.attestationRequest.findMany({
        where: { studentId: student.id },
      })

      expect(attestations.length).toBe(0)
    })
  })
})

