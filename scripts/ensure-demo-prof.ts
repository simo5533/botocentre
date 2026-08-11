/**
 * Crée / réinitialise le compte démo professeur.
 * Usage: npx tsx scripts/ensure-demo-prof.ts
 */
import { PrismaClient } from "@prisma/client"
import bcrypt from "bcryptjs"

const prisma = new PrismaClient()
const EMAIL = "prof@ecole.ma"
const PASSWORD = "prof123"

async function main() {
  const password = await bcrypt.hash(PASSWORD, 10)
  const prof = await prisma.admin.upsert({
    where: { email: EMAIL },
    update: {
      password,
      role: "PROFESSEUR",
      isActive: true,
      firstName: "Karim",
      lastName: "Benjelloun",
      modules: "Mathématiques,Algorithmique",
    },
    create: {
      email: EMAIL,
      password,
      firstName: "Karim",
      lastName: "Benjelloun",
      role: "PROFESSEUR",
      isActive: true,
      modules: "Mathématiques,Algorithmique",
    },
  })

  let classe = await prisma.classe.findFirst({
    where: { filiere: "Collège", annee: "2ème année collège" },
  })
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

  console.log("OK professeur")
  console.log(`  email: ${EMAIL}`)
  console.log(`  mot de passe: ${PASSWORD}`)
  console.log(`  rôle: ${prof.role} actif=${prof.isActive}`)
  console.log("  Connexion: Type de compte = Professeur  (pas Administration)")
}

main()
  .catch((e) => {
    console.error(e instanceof Error ? e.message : e)
    process.exit(1)
  })
  .finally(() => prisma.$disconnect())
