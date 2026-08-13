/**
 * Crée / réinitialise la famille démo : élève + parent + prof (même classe).
 * Usage: npx tsx scripts/ensure-demo-family.ts
 */
import { PrismaClient } from "@prisma/client"
import bcrypt from "bcryptjs"

const prisma = new PrismaClient()

const STUDENT = { email: "basma@ecole.ma", password: "password123", firstName: "Basma", lastName: "Ouarid" }
const PARENT = { email: "parent.ouarid@ecole.ma", password: "parent123", firstName: "Rachid", lastName: "Ouarid" }
const PROF = { email: "prof@ecole.ma", password: "prof123", firstName: "Karim", lastName: "Benjelloun" }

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

  console.log("OK famille démo — même classe:", classe.name)
  console.log("")
  console.log("Élève   ", STUDENT.email, "/", STUDENT.password, " → /login (Élève)")
  console.log("Parent  ", PARENT.email, "/", PARENT.password, " → /login (Parents) ou /parent/login")
  console.log("Prof    ", PROF.email, "/", PROF.password, " → /login (Professeur) ou /prof/login")
  console.log("")
  console.log(`Liens: élève classId=${student.classId} parentId=${student.parentId} | prof id=${prof.id}`)
}

main()
  .catch((e) => {
    console.error(e instanceof Error ? e.message : e)
    process.exit(1)
  })
  .finally(() => prisma.$disconnect())
