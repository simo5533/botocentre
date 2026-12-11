import { centreTransaction } from './transaction'

export async function archiveStudent(id: number, adminId: number) {
  return centreTransaction(async tx => {
    const student = await tx.student.findUnique({ where: { id }, select: { archivedAt: true, classId: true } })
    if (!student || student.archivedAt) return student
    const archivedAt = new Date()
    await tx.student.update({ where: { id }, data: { archivedAt, classId: null } })
    await tx.studentSubjectEnrollment.updateMany({
      where: { studentId: id, status: { in: ['ACTIVE', 'SUSPENDED'] } },
      data: { status: 'STOPPED', stoppedAt: archivedAt },
    })
    await tx.auditLog.create({ data: {
      actorType: 'ADMIN', actorId: adminId, action: 'ARCHIVE_STUDENT', entityType: 'STUDENT', entityId: id,
      details: JSON.stringify({ previousClassId: student.classId }),
    } })
    return { archivedAt }
  })
}
