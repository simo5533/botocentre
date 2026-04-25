/**
 * Script to create or update admin account
 * 
 * Usage: npx ts-node scripts/create-admin.ts
 */

import { PrismaClient } from "@prisma/client"
import bcrypt from "bcryptjs"

const prisma = new PrismaClient()

async function createAdmin() {
  try {
    console.log("🔐 Création/Mise à jour du compte admin...")
    
    const email = "admin@ecole.ma"
    const password = "admin123"
    const hashedPassword = await bcrypt.hash(password, 10)
    
    const admin = await prisma.admin.upsert({
      where: { email },
      update: {
        password: hashedPassword,
        isActive: true,
      },
      create: {
        email,
        password: hashedPassword,
        firstName: "Admin",
        lastName: "System",
        role: "SUPER_ADMIN",
        isActive: true,
      },
    })
    
    console.log("✅ Admin créé/mis à jour avec succès!")
    console.log("\n📋 Identifiants:")
    console.log(`  Email: ${admin.email}`)
    console.log(`  Mot de passe: ${password}`)
    console.log(`  Rôle: ${admin.role}`)
    console.log(`  Statut: ${admin.isActive ? "Actif" : "Inactif"}`)
    
    // Also create scolarite admin if it doesn't exist
    const scolariteEmail = "scolarite@ecole.ma"
    const scolaritePassword = "admin123"
    const scolariteHashedPassword = await bcrypt.hash(scolaritePassword, 10)
    
    try {
      const scolariteAdmin = await prisma.admin.upsert({
        where: { email: scolariteEmail },
        update: {
          password: scolariteHashedPassword,
          isActive: true,
        },
        create: {
          email: scolariteEmail,
          password: scolariteHashedPassword,
          firstName: "Scolarité",
          lastName: "Admin",
          role: "scolarite",
          isActive: true,
        },
      })
      
      console.log("\n✅ Admin scolarité créé/mis à jour!")
      console.log(`  Email: ${scolariteAdmin.email}`)
      console.log(`  Mot de passe: ${scolaritePassword}`)
    } catch (err) {
      console.log("\n⚠️  Admin scolarité non créé (peut déjà exister)")
    }
    
    await prisma.$disconnect()
    process.exit(0)
  } catch (error) {
    console.error("❌ Erreur:", error)
    console.error("\n💡 Solutions:")
    console.error("  1. Vérifiez que Prisma est configuré: npx prisma generate")
    console.error("  2. Vérifiez la base de données: npx prisma migrate dev")
    await prisma.$disconnect()
    process.exit(1)
  }
}

createAdmin()

