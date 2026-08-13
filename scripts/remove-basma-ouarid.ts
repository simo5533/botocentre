/**
 * Supprime définitivement Basma Ouarid et le parent Ouarid de la base.
 * Usage: npx tsx scripts/remove-basma-ouarid.ts
 */
import { PrismaClient } from "@prisma/client"

const prisma = new PrismaClient()

const STUDENT_EMAIL = "basma@ecole.ma"
const PARENT_EMAIL = "parent.ouarid@ecole.ma"

async function main() {
  const student = await prisma.student.findUnique({ where: { email: STUDENT_EMAIL } })
  if (student) {
    await prisma.student.delete({ where: { id: student.id } })
    console.log("Supprimé élève:", STUDENT_EMAIL)
  } else {
    console.log("Élève déjà absent:", STUDENT_EMAIL)
  }

  const parent = await prisma.parent.findUnique({
    where: { email: PARENT_EMAIL },
    include: { students: { select: { id: true } } },
  })
  if (parent) {
    if (parent.students.length > 0) {
      await prisma.student.updateMany({
        where: { parentId: parent.id },
        data: { parentId: null },
      })
    }
    await prisma.parent.delete({ where: { id: parent.id } })
    console.log("Supprimé parent:", PARENT_EMAIL)
  } else {
    console.log("Parent déjà absent:", PARENT_EMAIL)
  }

  console.log("OK — Basma Ouarid retirée définitivement.")
}

main()
  .catch((e) => {
    console.error(e instanceof Error ? e.message : e)
    process.exit(1)
  })
  .finally(() => prisma.$disconnect())
