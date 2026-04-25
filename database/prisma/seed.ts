/**
 * Prisma Seed Script
 * 
 * Idempotent seed function that creates:
 * - Demo student account
 * - Admin account
 * - Sample attestations
 * - Sample knowledge base documents
 */

import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcryptjs'

const prisma = new PrismaClient()

async function main() {
  console.log('🌱 Starting database seed...')

  // ============================================================================
  // 1. CREATE DEMO STUDENT
  // ============================================================================
  
  const studentPassword = await bcrypt.hash('password123', 10)
  
  const student = await prisma.student.upsert({
    where: { email: 'basma@ecole.ma' },
    update: {},
    create: {
      email: 'basma@ecole.ma',
      password: studentPassword,
      firstName: 'Basma',
      lastName: 'Ouarid',
      filiere: 'Collège',
      annee: '2ème année collège',
    },
  })

  console.log('✅ Created/updated student:', student.email)

  // ============================================================================
  // 2. CREATE ADMIN ACCOUNT
  // ============================================================================
  
  const adminPassword = await bcrypt.hash('admin123', 10)
  
  const admin = await prisma.admin.upsert({
    where: { email: 'admin@ecole.ma' },
    update: {},
    create: {
      email: 'admin@ecole.ma',
      password: adminPassword,
      firstName: 'Admin',
      lastName: 'System',
      role: 'SUPER_ADMIN',
      isActive: true,
    },
  })

  console.log('✅ Created/updated admin:', admin.email)

  // ============================================================================
  // 3. CREATE SAMPLE ATTESTATIONS
  // ============================================================================
  
  // Only create if they don't exist (check by studentId + status)
  const existingAttestations = await prisma.attestationRequest.findMany({
    where: { studentId: student.id },
  })

  if (existingAttestations.length === 0) {
    await prisma.attestationRequest.createMany({
      data: [
        {
          studentId: student.id,
          status: 'TERMINEE',
          downloadUrl: '/attestations/1/download',
        },
        {
          studentId: student.id,
          status: 'EN_COURS',
        },
      ],
    })
    console.log('✅ Created sample attestations')
  } else {
    console.log('ℹ️  Attestations already exist, skipping...')
  }

  // ============================================================================
  // 4. CREATE SAMPLE KNOWLEDGE BASE DOCUMENTS
  // ============================================================================
  
  const existingDocs = await prisma.knowledgeDocument.findMany()
  
  if (existingDocs.length === 0) {
    const knowledgeDocs = [
      {
        title: 'Comment générer une attestation de scolarité',
        content: `Pour générer une attestation de scolarité :
1. Connectez-vous à votre portail étudiant
2. Accédez à la section "Attestations"
3. Cliquez sur "Générer mon attestation"
4. Votre attestation sera disponible dans les 24 heures
5. Vous pourrez la télécharger au format PDF`,
        category: 'PROCEDURE',
        source: 'https://portail.ecole.ma/guide',
      },
      {
        title: 'Procédure d\'inscription',
        content: `L'inscription se fait en plusieurs étapes :
1. Remplir le formulaire en ligne
2. Fournir les documents requis (copie CNI, photos, etc.)
3. Payer les frais d'inscription
4. Valider votre inscription auprès du secrétariat`,
        category: 'PROCEDURE',
        source: 'https://portail.ecole.ma/inscription',
      },
      {
        title: 'FAQ - Questions fréquentes',
        content: `Q: Comment récupérer mes notes ?
R: Les notes sont disponibles dans votre espace étudiant après chaque session d'examen.

Q: Comment contester une note ?
R: Vous pouvez déposer une demande de contestation dans les 7 jours suivant la publication des notes.

Q: Quels sont les horaires du secrétariat ?
R: Le secrétariat est ouvert du lundi au vendredi de 8h à 17h.`,
        category: 'FAQ',
        source: 'https://portail.ecole.ma/faq',
      },
    ]

    for (const docData of knowledgeDocs) {
      await prisma.knowledgeDocument.create({
        data: docData,
      })
    }
    console.log('✅ Created sample knowledge base documents')
  } else {
    console.log('ℹ️  Knowledge documents already exist, skipping...')
  }

  // ============================================================================
  // 5. CREATE WELCOME CHAT MESSAGE
  // ============================================================================
  
  const existingMessages = await prisma.chatMessage.findMany({
    where: { studentId: student.id },
  })

  if (existingMessages.length === 0) {
    await prisma.chatMessage.create({
      data: {
        studentId: student.id,
        sender: 'ASSISTANT',
        text: 'Bonjour ! Je suis votre assistant virtuel. Comment puis-je vous aider aujourd\'hui ?',
      },
    })
    console.log('✅ Created welcome chat message')
  } else {
    console.log('ℹ️  Chat messages already exist, skipping...')
  }

  console.log('✨ Seed completed successfully!')
  console.log('\n📋 Demo credentials:')
  console.log('  Student: basma@ecole.ma / password123')
  console.log('  Admin: admin@ecole.ma / admin123')
}

main()
  .catch((e) => {
    console.error('❌ Seed failed:', e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })

