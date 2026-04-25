import type { PrismaClient } from "@prisma/client"

type Tx = Omit<PrismaClient, "$connect" | "$disconnect" | "$on" | "$transaction" | "$use" | "$extends">

export type ClassRosterArchiveSummary = {
  archiveId: number
  classId: number
  className: string
  studentCount: number
}

function buildClassContextJson(
  scheduleSlots: Array<{
    dayOfWeek: number
    startTime: string
    endTime: string
    subject: string
    room: string | null
    professor: { id: number; email: string; firstName: string | null; lastName: string | null } | null
  }>,
  moduleGradeConfigs: Array<{ professorId: number; moduleName: string; numGrades: number; createdAt: Date }>,
) {
  return JSON.stringify({
    scheduleSlots,
    moduleGradeConfigs: moduleGradeConfigs.map((m) => ({
      professorId: m.professorId,
      moduleName: m.moduleName,
      numGrades: m.numGrades,
      createdAt: m.createdAt.toISOString(),
    })),
  })
}

/**
 * Archive l’effectif d’une classe pour une année scolaire (remplace une archive existante même année + même classe).
 */
export async function archiveClassRosterForYear(
  tx: Tx,
  params: { schoolYear: string; classId: number },
): Promise<ClassRosterArchiveSummary | null> {
  const { schoolYear, classId } = params

  const classe = await tx.classe.findUnique({
    where: { id: classId },
    include: {
      students: {
        include: {
          parent: { select: { id: true, email: true, firstName: true, lastName: true } },
          grades: {
            include: {
              professor: { select: { id: true, email: true, firstName: true, lastName: true } },
            },
          },
          yearDecisions: { where: { schoolYear } },
          transportChoices: {
            where: { schoolYear },
            include: { plan: true },
          },
          transportHebergementChoices: { where: { schoolYear } },
          preferences: true,
          canteenSubscriptions: { take: 36 },
          canteenReservations: { take: 400, orderBy: { mealDate: "desc" } },
          classAbsences: {
            take: 3000,
            orderBy: { date: "desc" },
            include: {
              slot: {
                select: {
                  dayOfWeek: true,
                  startTime: true,
                  endTime: true,
                  subject: true,
                  room: true,
                },
              },
            },
          },
          attestations: {
            take: 80,
            orderBy: { createdAt: "desc" },
            select: { id: true, status: true, createdAt: true, updatedAt: true },
          },
        },
      },
      scheduleSlots: {
        include: {
          professor: { select: { id: true, email: true, firstName: true, lastName: true } },
        },
      },
    },
  })

  if (!classe || classe.students.length === 0) return null

  const moduleGradeConfigs = await tx.moduleGradeConfig.findMany({
    where: { classId },
    select: { professorId: true, moduleName: true, numGrades: true, createdAt: true },
  })

  const scheduleSlots = classe.scheduleSlots.map((s) => ({
    dayOfWeek: s.dayOfWeek,
    startTime: s.startTime,
    endTime: s.endTime,
    subject: s.subject,
    room: s.room,
    professor: s.professor,
  }))

  const classContextJson = buildClassContextJson(scheduleSlots, moduleGradeConfigs)

  await tx.archivedStudentSnapshot.deleteMany({
    where: { roster: { schoolYear, classId } },
  })
  await tx.classRosterArchive.deleteMany({
    where: { schoolYear, classId },
  })

  const roster = await tx.classRosterArchive.create({
    data: {
      schoolYear,
      classId,
      className: classe.name,
      classFiliere: classe.filiere,
      classAnnee: classe.annee,
      classCapacity: classe.capacity,
      classContextJson,
    },
  })

  for (const st of classe.students) {
    const payload = {
      schoolYear,
      student: {
        id: st.id,
        email: st.email,
        firstName: st.firstName,
        lastName: st.lastName,
        filiere: st.filiere,
        annee: st.annee,
        classId: st.classId,
        parentId: st.parentId,
        createdAt: st.createdAt.toISOString(),
        updatedAt: st.updatedAt.toISOString(),
        twoFactorEnabled: st.twoFactorEnabled,
        financialStatus: st.financialStatus,
        isLoginBlocked: st.isLoginBlocked,
        loginBlockedMessage: st.loginBlockedMessage,
      },
      parent: st.parent
        ? {
            id: st.parent.id,
            email: st.parent.email,
            firstName: st.parent.firstName,
            lastName: st.parent.lastName,
          }
        : null,
      grades: st.grades.map((g) => ({
        id: g.id,
        professorId: g.professorId,
        moduleName: g.moduleName,
        semester: g.semester,
        gradeIndex: g.gradeIndex,
        value: g.value,
        validatedAt: g.validatedAt?.toISOString() ?? null,
        createdAt: g.createdAt.toISOString(),
        updatedAt: g.updatedAt.toISOString(),
        professor: g.professor
          ? {
              id: g.professor.id,
              email: g.professor.email,
              firstName: g.professor.firstName,
              lastName: g.professor.lastName,
            }
          : null,
      })),
      yearDecisions: st.yearDecisions,
      transportChoices: st.transportChoices.map((tc) => ({
        id: tc.id,
        studentId: tc.studentId,
        planId: tc.planId,
        schoolYear: tc.schoolYear,
        createdAt: tc.createdAt.toISOString(),
        plan: tc.plan
          ? {
              id: tc.plan.id,
              name: tc.plan.name,
              description: tc.plan.description,
              price: tc.plan.price,
              zone: tc.plan.zone,
              features: tc.plan.features,
              active: tc.plan.active,
              sortOrder: tc.plan.sortOrder,
            }
          : null,
      })),
      transportHebergementChoices: st.transportHebergementChoices,
      preferences: st.preferences,
      canteenSubscriptions: st.canteenSubscriptions,
      canteenReservations: st.canteenReservations.map((r) => ({
        id: r.id,
        studentId: r.studentId,
        mealDate: r.mealDate.toISOString(),
        subscriptionId: r.subscriptionId,
        createdAt: r.createdAt.toISOString(),
      })),
      classAbsences: st.classAbsences.map((a) => ({
        id: a.id,
        date: a.date,
        justified: a.justified,
        createdAt: a.createdAt.toISOString(),
        slot: a.slot,
      })),
      attestations: st.attestations,
    }

    await tx.archivedStudentSnapshot.create({
      data: {
        rosterArchiveId: roster.id,
        studentId: st.id,
        identityEmail: st.email,
        snapshotJson: JSON.stringify(payload),
      },
    })
  }

  return {
    archiveId: roster.id,
    classId,
    className: classe.name,
    studentCount: classe.students.length,
  }
}

/**
 * Archive toutes les classes qui ont au moins un élève affecté (pour une année scolaire donnée).
 */
export async function archiveAllClassRostersForSchoolYear(tx: Tx, schoolYear: string): Promise<ClassRosterArchiveSummary[]> {
  const assigned = await tx.student.findMany({
    where: { classId: { not: null } },
    select: { classId: true },
  })
  const classIds = [...new Set(assigned.map((r) => r.classId).filter((id): id is number => id != null))].sort(
    (a, b) => a - b,
  )

  const out: ClassRosterArchiveSummary[] = []
  for (const classId of classIds) {
    const row = await archiveClassRosterForYear(tx, { schoolYear, classId })
    if (row) out.push(row)
  }
  return out
}
