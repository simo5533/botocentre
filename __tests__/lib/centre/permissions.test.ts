/** @jest-environment node */
import { NextRequest } from 'next/server'
import { GET } from '@/app/api/parent/centre/route'
import { prisma } from '@/database/db'
import { getStudentCentreDossier } from '@/lib/centre/student-dossier'
import { canAccessAdminPortal } from '@/lib/admin/auth-constants'

jest.mock('@/lib/parent-auth', () => ({ requireParent: async () => ({ parentId: 7 }) }))
jest.mock('@/database/db', () => ({ prisma: { student: { findFirst: jest.fn() } } }))
jest.mock('@/lib/centre/student-dossier', () => ({ getStudentCentreDossier: jest.fn() }))

it('checks both the selected child and the authenticated guardian before returning financial records', async () => {
  const lookup = prisma.student.findFirst as jest.Mock
  lookup.mockResolvedValueOnce(null)
  const response = await GET(new NextRequest('http://localhost/api/parent/centre?studentId=19'))
  expect(lookup).toHaveBeenCalledWith({ where: { id: 19, parentId: 7 }, select: { id: true } })
  expect(response.status).toBe(404)
  expect(getStudentCentreDossier).not.toHaveBeenCalled()
})

it('allows the guardian to open a linked child', async () => {
  ;(prisma.student.findFirst as jest.Mock).mockResolvedValueOnce({ id: 20 })
  ;(getStudentCentreDossier as jest.Mock).mockResolvedValueOnce({ enrollments: [], invoices: [] })
  const response = await GET(new NextRequest('http://localhost/api/parent/centre?studentId=20'))
  expect(response.status).toBe(200)
  expect(getStudentCentreDossier).toHaveBeenCalledWith(20)
})

it('rejects teacher, driver and family roles from the administration', () => {
  for (const role of ['PROFESSEUR', 'DRIVER', 'PARENT', 'STUDENT', null])
    expect(canAccessAdminPortal(role)).toBe(false)
  expect(canAccessAdminPortal('admin')).toBe(true)
})
