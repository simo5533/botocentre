/**
 * Famille démo (hors Basma) : élève + parent + prof dans la même classe.
 * Usage: npx tsx scripts/ensure-demo-family.ts
 */
import { PrismaClient } from "@prisma/client"
import bcrypt from "bcryptjs"

const prisma = new PrismaClient()

const STUDENT = {
  email: "adam@ecole.ma",
  password: "adam123",
  firstName: "Adam",
  lastName: "Alami",
}
const PARENT = {
  email: "parent.alami@ecole.ma",
  password: "parent123",
  firstName: "Said",
  lastName: "Alami",
}
const PROF = {
  email: "prof@ecole.ma",
  password: "prof123",
  firstName: "Karim",
  lastName: "Benjelloun",
}

async function main() {
  const studentHash = await bcrypt.hash(STUDENT.password, 10)
  const parentHash = await bcrypt.hash(PARENT.password, 10)
  const profHash = await bcrypt.hash(PROF.password, 10)

  let classe = await prisma.classe.findFirst({
    where: { filiere: "Collège", annee: "2ème année collège", name: "2ème collège A" },
  })
  if (!classe) {
    classe = await prisma.classe.findFirst({
      where: { filiere: "Collège", annee: "2ème année collège" },
    })
  }
  if (!classe) {
    classe = await prisma.classe.create({
      data: {
        name: "2ème collège A",
        filiere: "Collège",
        annee: "2ème année collège",
        capacity: 30,
      },
    })
  }

  const prof = await prisma.admin.upsert({
    where: { email: PROF.email },
    update: {
      password: profHash,
      role: "PROFESSEUR",
      isActive: true,
      firstName: PROF.firstName,
      lastName: PROF.lastName,
      modules: "Mathématiques,Algorithmique",
    },
    create: {
      email: PROF.email,
      password: profHash,
      firstName: PROF.firstName,
      lastName: PROF.lastName,
      role: "PROFESSEUR",
      isActive: true,
      modules: "Mathématiques,Algorithmique",
    },
  })

  const parent = await prisma.parent.upsert({
    where: { email: PARENT.email },
    update: {
      password: parentHash,
      firstName: PARENT.firstName,
      lastName: PARENT.lastName,
    },
    create: {
      email: PARENT.email,
      password: parentHash,
      firstName: PARENT.firstName,
      lastName: PARENT.lastName,
    },
  })

  const student = await prisma.student.upsert({
    where: { email: STUDENT.email },
    update: {
      password: studentHash,
      firstName: STUDENT.firstName,
      lastName: STUDENT.lastName,
      filiere: "Collège",
      annee: "2ème année collège",
      classId: classe.id,
      parentId: parent.id,
      financialStatus: "PAID",
      isLoginBlocked: false,
    },
    create: {
      email: STUDENT.email,
      password: studentHash,
      firstName: STUDENT.firstName,
      lastName: STUDENT.lastName,
      filiere: "Collège",
      annee: "2ème année collège",
      classId: classe.id,
      parentId: parent.id,
      financialStatus: "PAID",
    },
  })

  const slot = await prisma.classScheduleSlot.findFirst({
    where: { classId: classe.id, professorId: prof.id },
  })
  if (!slot) {
    await prisma.classScheduleSlot.create({
      data: {
        classId: classe.id,
        dayOfWeek: 1,
        startTime: "08:30",
        endTime: "10:00",
        subject: "Mathématiques",
        room: "Salle 101",
        professorId: prof.id,
      },
    })
  }

  await prisma.moduleGradeConfig.upsert({
    where: {
      professorId_classId_moduleName: {
        professorId: prof.id,
        classId: classe.id,
        moduleName: "Mathématiques",
      },
    },
    create: {
      professorId: prof.id,
      classId: classe.id,
      moduleName: "Mathématiques",
      numGrades: 3,
    },
    update: { numGrades: 3 },
  })

  const now = new Date()
  for (const semester of [1, 2] as const) {
    for (const g of [
      { gradeIndex: 1, value: 14 },
      { gradeIndex: 2, value: 12.5 },
      { gradeIndex: 3, value: 15 },
    ]) {
      await prisma.studentGrade.upsert({
        where: {
          studentId_professorId_moduleName_semester_gradeIndex: {
            studentId: student.id,
            professorId: prof.id,
            moduleName: "Mathématiques",
            semester,
            gradeIndex: g.gradeIndex,
          },
        },
        create: {
          studentId: student.id,
          professorId: prof.id,
          moduleName: "Mathématiques",
          semester,
          gradeIndex: g.gradeIndex,
          value: g.value,
          validatedAt: now,
        },
        update: { value: g.value, validatedAt: now },
      })
    }
  }

  console.log("OK famille démo — classe:", classe.name)
  console.log("")
  console.log("Élève   ", STUDENT.email, "/", STUDENT.password, " → /login (Élève)")
  console.log("Parent  ", PARENT.email, "/", PARENT.password, " → /login (Parents)")
  console.log("Prof    ", PROF.email, "/", PROF.password, " → /login (Professeur)")
}

main()
  .catch((e) => {
    console.error(e instanceof Error ? e.message : e)
    process.exit(1)
  })
  .finally(() => prisma.$disconnect())
