/**
 * Renomme le compte élève démo Basma Ouarid → Mohamed Alami (mohamed@ecole.ma).
 * Usage: npx tsx scripts/rename-demo-student-to-mohamed.ts
 */
import { PrismaClient } from "@prisma/client"

const prisma = new PrismaClient()

const TARGET_EMAIL = "mohamed@ecole.ma"
const LEGACY_EMAILS = ["basma@ecole.ma", "adam@ecole.ma"] as const
const PARENT_LEGACY_EMAIL = "parent.ouarid@ecole.ma"

async function main() {
  let target = await prisma.student.findUnique({ where: { email: TARGET_EMAIL } })

  for (const legacyEmail of LEGACY_EMAILS) {
    const legacy = await prisma.student.findUnique({ where: { email: legacyEmail } })
    if (!legacy) continue

    if (!target) {
      target = await prisma.student.update({
        where: { id: legacy.id },
        data: {
          email: TARGET_EMAIL,
          firstName: "Mohamed",
          lastName: "Alami",
        },
      })
      console.log(`Renommé ${legacyEmail} → ${TARGET_EMAIL} (Mohamed Alami)`)
      continue
    }

    if (legacy.id !== target.id) {
      await prisma.student.delete({ where: { id: legacy.id } })
      console.log(`Supprimé doublon legacy: ${legacyEmail}`)
    }
  }

  if (target) {
    await prisma.student.update({
      where: { id: target.id },
      data: { firstName: "Mohamed", lastName: "Alami" },
    })
    console.log("Compte élève démo:", TARGET_EMAIL, "— Mohamed Alami")
  } else {
    console.log("Aucun compte legacy trouvé. Lancez npm run prisma:seed pour créer mohamed@ecole.ma")
  }

  const legacyParent = await prisma.parent.findUnique({ where: { email: PARENT_LEGACY_EMAIL } })
  if (legacyParent) {
    const linked = await prisma.student.count({ where: { parentId: legacyParent.id } })
    if (linked === 0) {
      await prisma.parent.delete({ where: { id: legacyParent.id } })
      console.log("Parent legacy supprimé:", PARENT_LEGACY_EMAIL)
    }
  }

  const basmaByName = await prisma.student.updateMany({
    where: { firstName: "Basma", lastName: "Ouarid" },
    data: { firstName: "Mohamed", lastName: "Alami" },
  })
  if (basmaByName.count > 0) {
    console.log(`Mis à jour ${basmaByName.count} élève(s) Basma Ouarid → Mohamed Alami`)
  }

  console.log("OK.")
}

main()
  .catch((e) => {
    console.error(e instanceof Error ? e.message : e)
    process.exit(1)
  })
  .finally(() => prisma.$disconnect())
