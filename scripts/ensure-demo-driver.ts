/**
 * Crée / réinitialise le compte démo chauffeur.
 * Usage: npx tsx scripts/ensure-demo-driver.ts
 */
import { PrismaClient } from "@prisma/client"
import bcrypt from "bcryptjs"

const prisma = new PrismaClient()
const EMAIL = "chauffeur@ecole.ma"
const PASSWORD = "chauffeur123"

async function main() {
  const password = await bcrypt.hash(PASSWORD, 10)
  const driver = await prisma.admin.upsert({
    where: { email: EMAIL },
    update: {
      password,
      role: "DRIVER",
      isActive: true,
      firstName: "Hassan",
      lastName: "El Idrissi",
    },
    create: {
      email: EMAIL,
      password,
      firstName: "Hassan",
      lastName: "El Idrissi",
      role: "DRIVER",
      isActive: true,
    },
  })
  console.log("OK chauffeur")
  console.log(`  email: ${EMAIL}`)
  console.log(`  mot de passe: ${PASSWORD}`)
  console.log(`  rôle: ${driver.role} actif=${driver.isActive}`)
  console.log("  Connexion: /driver/login")
}

main()
  .catch((e) => {
    console.error(e instanceof Error ? e.message : e)
    process.exit(1)
  })
  .finally(() => prisma.$disconnect())
