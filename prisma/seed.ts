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
    update: {
      password: studentPassword,
      firstName: 'Basma',
      lastName: 'Ouarid',
      filiere: 'Collège',
      annee: '2ème année collège',
    },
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
  // 2b. CREATE DEMO PROFESSOR (Admin with role PROFESSEUR – login via /prof/login)
  // ============================================================================

  const profPassword = await bcrypt.hash('prof123', 10)
  const prof = await prisma.admin.upsert({
    where: { email: 'prof@ecole.ma' },
    update: {
      password: profPassword,
      role: 'PROFESSEUR',
      isActive: true,
      firstName: 'Karim',
      lastName: 'Benjelloun',
      modules: 'Mathématiques,Algorithmique',
    },
    create: {
      email: 'prof@ecole.ma',
      password: profPassword,
      firstName: 'Karim',
      lastName: 'Benjelloun',
      role: 'PROFESSEUR',
      isActive: true,
      modules: 'Mathématiques,Algorithmique',
    },
  })
  console.log('✅ Created/updated professor:', prof.email)

  const driverPassword = await bcrypt.hash('chauffeur123', 10)
  const driver = await prisma.admin.upsert({
    where: { email: 'chauffeur@ecole.ma' },
    update: {
      password: driverPassword,
      role: 'DRIVER',
      isActive: true,
      firstName: 'Hassan',
      lastName: 'El Idrissi',
    },
    create: {
      email: 'chauffeur@ecole.ma',
      password: driverPassword,
      firstName: 'Hassan',
      lastName: 'El Idrissi',
      role: 'DRIVER',
      isActive: true,
    },
  })
  console.log('✅ Created/updated driver:', driver.email)

  // ============================================================================
  // 2c. CLASSE + EDT POUR LE PROF (prof a un compte et enseigne déjà une classe)
  // ============================================================================

  let classe = await prisma.classe.findFirst({
    where: { filiere: 'Collège', annee: '2ème année collège' },
  })
  if (!classe) {
    classe = await prisma.classe.create({
      data: {
        name: '2ème collège A',
        filiere: 'Collège',
        annee: '2ème année collège',
        capacity: 30,
      },
    })
    console.log('✅ Created class:', classe.name)
  }
  await prisma.student.updateMany({
    where: { id: student.id },
    data: { classId: classe.id },
  })
  const existingSlot = await prisma.classScheduleSlot.findFirst({
    where: { classId: classe.id, professorId: prof.id },
  })
  if (!existingSlot) {
    await prisma.classScheduleSlot.create({
      data: {
        classId: classe.id,
        dayOfWeek: 1,
        startTime: '08:30',
        endTime: '10:00',
        subject: 'Mathématiques',
        room: 'Salle 101',
        professorId: prof.id,
      },
    })
    await prisma.classScheduleSlot.create({
      data: {
        classId: classe.id,
        dayOfWeek: 3,
        startTime: '10:30',
        endTime: '12:00',
        subject: 'Mathématiques',
        room: 'Salle 101',
        professorId: prof.id,
      },
    })
    console.log('✅ Created schedule slots for prof', prof.email, 'in class', classe.name)
  }

  // ============================================================================
  // 2d. CLASSES ET ÉTUDIANTS POUR TESTS (remplir les classes)
  // ============================================================================

  const classesToSeed: { filiere: string; annee: string; name: string; studentCount: number }[] = [
    { filiere: 'Primaire', annee: '1ère année primaire', name: 'CP A', studentCount: 5 },
    { filiere: 'Collège', annee: '1ère année collège', name: '1ère collège A', studentCount: 5 },
    { filiere: 'Collège', annee: '2ème année collège', name: '2ème collège A', studentCount: 4 },
    { filiere: 'Collège', annee: '3ème année collège', name: '3ème collège A', studentCount: 6 },
    { filiere: 'Lycée', annee: 'Tronc commun Sciences', name: 'Tronc commun Sc A', studentCount: 5 },
    { filiere: 'Lycée', annee: '1ère Bac Sciences Mathématiques', name: '1ère Bac Maths A', studentCount: 4 },
  ]

  const prenoms = ['Lina', 'Omar', 'Yasmine', 'Mehdi', 'Nadia', 'Hassan', 'Sara', 'Khalid', 'Fatima', 'Ibrahim']
  const noms = ['Alami', 'Benani', 'Tazi', 'Idrissi', 'Mansouri', 'Bennani', 'Chraibi', 'Fassi', 'Berrada', 'Kettani']

  for (const def of classesToSeed) {
    let c = await prisma.classe.findFirst({
      where: { filiere: def.filiere, annee: def.annee, name: def.name },
    })
    if (!c) {
      c = await prisma.classe.create({
        data: {
          name: def.name,
          filiere: def.filiere,
          annee: def.annee,
          capacity: 30,
        },
      })
      console.log('✅ Created class:', c.name, `(${def.annee})`)
    }

    const prefix = def.name
      .replace(/\s+/g, '-')
      .toLowerCase()
      .replace(/[èéêë]/g, 'e')
      .replace(/[àâ]/g, 'a')
      .replace(/[^a-z0-9-]/g, '')
    for (let i = 1; i <= def.studentCount; i++) {
      const email = `${prefix}-${i}@ecole.ma`
      const existingStudent = await prisma.student.findUnique({ where: { email } })
      if (existingStudent) {
        if (existingStudent.classId !== c.id) {
          await prisma.student.update({
            where: { id: existingStudent.id },
            data: { classId: c.id, filiere: def.filiere, annee: def.annee },
          })
        }
        continue
      }
      const prenom = prenoms[(i - 1) % prenoms.length]
      const nom = noms[(i - 1) % noms.length]
      await prisma.student.create({
        data: {
          email,
          password: studentPassword,
          firstName: prenom,
          lastName: `${nom} ${i}`,
          filiere: def.filiere,
          annee: def.annee,
          classId: c.id,
        },
      })
    }
  }

  const totalInClasses = await prisma.student.count({ where: { classId: { not: null } } })
  console.log('✅ Classes remplies pour tests. Étudiants avec classe assignée:', totalInClasses)

  // ============================================================================
  // 2e. SALLES (pour EDT)
  // ============================================================================
  const roomNames: { name: string; zone: string | null; capacity: number }[] = [
    { name: 'Salle 101', zone: 'Bâtiment A', capacity: 30 },
    { name: 'Salle 102', zone: 'Bâtiment A', capacity: 28 },
    { name: 'Amphi 1', zone: '—', capacity: 120 },
    { name: 'Labo Maths', zone: 'Bâtiment B', capacity: 24 },
  ]
  for (const r of roomNames) {
    const zone = r.zone ?? '—'
    await prisma.room.upsert({
      where: { name_zone: { name: r.name, zone } },
      create: { name: r.name, zone, capacity: r.capacity },
      update: { capacity: r.capacity },
    })
  }
  console.log('✅ Salles créées/vérifiées')

  // ============================================================================
  // 2f. MODULES PAR ANNÉE (coefficients pour bulletins / moyennes)
  // ============================================================================
  const modulesParAnnee: { annee: string; moduleName: string; coefficient: number }[] = [
    { annee: '2ème année collège', moduleName: 'Mathématiques', coefficient: 3 },
    { annee: '2ème année collège', moduleName: 'Français', coefficient: 3 },
    { annee: '2ème année collège', moduleName: 'Sciences', coefficient: 2 },
    { annee: '3ème année collège', moduleName: 'Mathématiques', coefficient: 3 },
    { annee: '3ème année collège', moduleName: 'Français', coefficient: 3 },
    { annee: '3ème année collège', moduleName: 'Sciences', coefficient: 2 },
    { annee: 'Tronc commun Sciences', moduleName: 'Mathématiques', coefficient: 4 },
    { annee: 'Tronc commun Sciences', moduleName: 'Sciences physiques', coefficient: 3 },
    { annee: '1ère Bac Sciences Mathématiques', moduleName: 'Mathématiques', coefficient: 5 },
    { annee: '1ère Bac Sciences Mathématiques', moduleName: 'Sciences physiques', coefficient: 4 },
  ]
  for (const m of modulesParAnnee) {
    await prisma.moduleParAnnee.upsert({
      where: { annee_moduleName: { annee: m.annee, moduleName: m.moduleName } },
      create: { annee: m.annee, moduleName: m.moduleName, coefficient: m.coefficient },
      update: { coefficient: m.coefficient },
    })
  }
  console.log('✅ Modules par année (coefficients) créés/vérifiés')

  // ============================================================================
  // 2g. NOTES VALIDÉES (2ème collège A – Maths, prof Karim) pour bulletin / décisions
  // ============================================================================
  const classe2Col = await prisma.classe.findFirst({
    where: { filiere: 'Collège', annee: '2ème année collège', name: '2ème collège A' },
  })
  if (classe2Col) {
    const students2Col = await prisma.student.findMany({
      where: { classId: classe2Col.id },
      select: { id: true },
    })
    await prisma.moduleGradeConfig.upsert({
      where: {
        professorId_classId_moduleName: {
          professorId: prof.id,
          classId: classe2Col.id,
          moduleName: 'Mathématiques',
        },
      },
      create: {
        professorId: prof.id,
        classId: classe2Col.id,
        moduleName: 'Mathématiques',
        numGrades: 3,
      },
      update: { numGrades: 3 },
    })
    const now = new Date()
    for (const s of students2Col) {
      for (const semester of [1, 2] as const) {
        const grades = [
          { gradeIndex: 1, value: 10 + Math.floor(Math.random() * 8) },
          { gradeIndex: 2, value: 9 + Math.floor(Math.random() * 9) },
          { gradeIndex: 3, value: 11 + Math.floor(Math.random() * 7) },
        ]
        for (const g of grades) {
          await prisma.studentGrade.upsert({
            where: {
              studentId_professorId_moduleName_semester_gradeIndex: {
                studentId: s.id,
                professorId: prof.id,
                moduleName: 'Mathématiques',
                semester,
                gradeIndex: g.gradeIndex,
              },
            },
            create: {
              studentId: s.id,
              professorId: prof.id,
              moduleName: 'Mathématiques',
              semester,
              gradeIndex: g.gradeIndex,
              value: g.value,
              validatedAt: now,
            },
            update: { value: g.value, validatedAt: now },
          })
        }
      }
    }
    console.log('✅ Notes Maths S1+S2 (validées) pour 2ème collège A:', students2Col.length, 'élèves')
  }

  // ============================================================================
  // 2h. MESSAGES AUX CLASSES (admin)
  // ============================================================================
  const classMsgCount = await prisma.classMessage.count()
  if (classMsgCount === 0 && admin.id) {
    const classesForMsg = await prisma.classe.findMany({
      take: 3,
      select: { id: true, name: true },
    })
    const messages = [
      'Rappel : réunion parents-professeurs la semaine prochaine. Consultez le calendrier.',
      'Les bulletins du 2ème trimestre seront disponibles à partir de vendredi.',
      'Merci de vérifier vos emplois du temps ; des modifications ont été apportées.',
    ]
    for (let i = 0; i < classesForMsg.length; i++) {
      await prisma.classMessage.create({
        data: {
          classId: classesForMsg[i].id,
          adminId: admin.id,
          text: messages[i] ?? messages[0],
        },
      })
    }
    console.log('✅ Messages aux classes créés')
  }

  // ============================================================================
  // 2i. ÉVÉNEMENTS CALENDRIER
  // ============================================================================
  const calendarCount = await prisma.calendarEvent.count()
  if (calendarCount === 0) {
    await prisma.calendarEvent.createMany({
      data: [
        { title: 'Rentrée scolaire', date: '1er septembre 2024', type: 'event', category: 'Rentrée', sortOrder: 1 },
        { title: 'Réunion parents-professeurs', date: '15 octobre 2024', type: 'event', category: 'Rentrée', sortOrder: 2 },
        { title: 'Vacances de Toussaint', date: '28 octobre - 3 novembre 2024', type: 'holiday', category: 'Vacances', sortOrder: 3 },
        { title: 'Session examens trimestre 1', date: '2-6 décembre 2024', type: 'exam', category: 'Examens', sortOrder: 4 },
        { title: 'Publication bulletins T1', date: '16 décembre 2024', type: 'event', category: 'Examens', sortOrder: 5 },
        { title: 'Vacances d\'hiver', date: '23 décembre 2024 - 5 janvier 2025', type: 'holiday', category: 'Vacances', sortOrder: 6 },
      ],
    })
    console.log('✅ Événements calendrier créés')
  }

  // ============================================================================
  // 2j. COMPTE PARENT + LIAISON À BASMA
  // ============================================================================
  const parentPassword = await bcrypt.hash('parent123', 10)
  const parentUser = await prisma.parent.upsert({
    where: { email: 'parent.ouarid@ecole.ma' },
    update: {
      password: parentPassword,
      firstName: 'Rachid',
      lastName: 'Ouarid',
    },
    create: {
      email: 'parent.ouarid@ecole.ma',
      password: parentPassword,
      firstName: 'Rachid',
      lastName: 'Ouarid',
    },
  })
  await prisma.student.updateMany({
    where: { id: student.id },
    data: { parentId: parentUser.id },
  })
  console.log('✅ Compte parent parent.ouarid@ecole.ma / parent123 (lié à Basma)')

  // ============================================================================
  // 2j-bis. FAMILLE DÉMO ADAM + PARENT (même classe que le prof)
  // ============================================================================
  const demoParentPassword = await bcrypt.hash('parent123', 10)
  const demoParent = await prisma.parent.upsert({
    where: { email: 'parent.alami@ecole.ma' },
    update: {
      password: demoParentPassword,
      firstName: 'Said',
      lastName: 'Alami',
    },
    create: {
      email: 'parent.alami@ecole.ma',
      password: demoParentPassword,
      firstName: 'Said',
      lastName: 'Alami',
    },
  })
  const demoStudentPassword = await bcrypt.hash('adam123', 10)
  const demoStudent = await prisma.student.upsert({
    where: { email: 'adam@ecole.ma' },
    update: {
      password: demoStudentPassword,
      firstName: 'Adam',
      lastName: 'Alami',
      filiere: 'Collège',
      annee: '2ème année collège',
      classId: classe.id,
      parentId: demoParent.id,
      financialStatus: 'PAID',
      isLoginBlocked: false,
    },
    create: {
      email: 'adam@ecole.ma',
      password: demoStudentPassword,
      firstName: 'Adam',
      lastName: 'Alami',
      filiere: 'Collège',
      annee: '2ème année collège',
      classId: classe.id,
      parentId: demoParent.id,
      financialStatus: 'PAID',
    },
  })
  console.log('✅ Famille démo adam@ecole.ma + parent.alami@ecole.ma (classe', classe.name + ')')
  void demoStudent

  // ============================================================================
  // 2k. QUELQUES ABSENCES (pour tester la liste absences)
  // ============================================================================
  if (classe2Col) {
    const slot = await prisma.classScheduleSlot.findFirst({
      where: { classId: classe2Col.id },
      select: { id: true },
    })
    if (slot) {
      const students2ColIds = await prisma.student.findMany({
        where: { classId: classe2Col.id },
        select: { id: true },
        take: 2,
      })
      const today = new Date().toISOString().slice(0, 10)
      for (const s of students2ColIds) {
        await prisma.classAbsence.upsert({
          where: {
            classScheduleSlotId_studentId_date: {
              classScheduleSlotId: slot.id,
              studentId: s.id,
              date: today,
            },
          },
          create: {
            classScheduleSlotId: slot.id,
            studentId: s.id,
            date: today,
          },
          update: {},
        })
      }
      console.log('✅ Quelques absences de test créées (aujourd\'hui)')
    }
  }

  // ============================================================================
  // 2l. ATTESTATIONS POUR PLUSIEURS ÉTUDIANTS
  // ============================================================================
  const studentsForAttestation = await prisma.student.findMany({
    where: { classId: { not: null } },
    select: { id: true },
    take: 8,
  })
  for (let i = 0; i < studentsForAttestation.length; i++) {
    const count = await prisma.attestationRequest.count({
      where: { studentId: studentsForAttestation[i].id },
    })
    if (count === 0) {
      await prisma.attestationRequest.create({
        data: {
          studentId: studentsForAttestation[i].id,
          status: i % 3 === 0 ? 'TERMINEE' : i % 3 === 1 ? 'EN_COURS' : 'ANNULEE',
        },
      })
    }
  }
  console.log('✅ Attestations de test pour plusieurs étudiants')

  // ============================================================================
  // 3. CREATE SAMPLE ATTESTATIONS (legacy – Basma garde 2 attestations si déjà là)
  // ============================================================================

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
        title: "Procédure d'inscription",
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
        text: "Bonjour ! Je suis votre assistant virtuel. Comment puis-je vous aider aujourd'hui ?",
      },
    })
    console.log('✅ Created welcome chat message')
  } else {
    console.log('ℹ️  Chat messages already exist, skipping...')
  }

  // ============================================================================
  // 6. CREATE DEFAULT TRANSPORT PLANS
  // ============================================================================

  const existingPlans = await prisma.transportPlan.count()
  if (existingPlans === 0) {
    await prisma.transportPlan.createMany({
      data: [
        {
          name: 'Navette Campus Nord',
          description: 'Navette dédiée depuis les quartiers nord vers le campus. Horaires calés sur les cours.',
          price: '150 MAD/mois',
          zone: 'Casablanca Nord',
          features: 'Trajet aller-retour quotidien\nHoraires adaptés aux emplois du temps\nConfort climatisé',
          sortOrder: 1,
        },
        {
          name: 'Navette Campus Sud',
          description: 'Desserte depuis Anfa, Ain Diab et quartiers sud. Arrêts fixes et sécurisés.',
          price: '150 MAD/mois',
          zone: 'Casablanca Sud',
          features: 'Plusieurs arrêts sur le trajet\nPassage matin et soir\nPlace assise garantie',
          sortOrder: 2,
        },
        {
          name: 'Abonnement bus urbain',
          description: 'Tarif étudiant pour le réseau de bus urbain. Accès illimité sur la zone campus.',
          price: '80 MAD/mois',
          zone: 'Toute la ville',
          features: 'Accès illimité au réseau\nCarte nominative\nRéduction étudiante',
          sortOrder: 3,
        },
        {
          name: 'Sans transport',
          description: "Vous vous organisez par vos propres moyens (véhicule personnel, covoiturage, etc.).",
          price: 'Gratuit',
          zone: '—',
          features: 'Aucun abonnement\nFlexibilité totale',
          sortOrder: 4,
        },
      ],
    })
    console.log('✅ Created default transport plans')
  } else {
    console.log('ℹ️  Transport plans already exist, skipping...')
  }

  // ============================================================================
  // 7. CRÉER 40 DEMANDES DE TRANSPORT (étudiants + choix par ville)
  // ============================================================================

  const { getCurrentSchoolYear } = await import('../lib/school-year')
  const schoolYear = await getCurrentSchoolYear(prisma)

  const villesMaroc = [
    'Agadir', 'Casablanca', 'Casablanca', 'Fès', 'Marrakech', 'Rabat', 'Tanger', 'Tétouan',
    'Oujda', 'Kénitra', 'Meknès', 'Salé', 'Nador', 'Safi', 'El Jadida', 'Mohammedia',
    'Béni Mellal', 'Settat', 'Khémisset', 'Larache', 'Khouribga', 'Berrechid', 'Taourirt',
    'Essaouira', 'Taza', 'Ouarzazate', 'Témara', 'Berkane', 'Chefchaouen', 'Errachidia',
  ]

  const existingTransportCount = await prisma.studentTransportHebergementChoice.count({
    where: { schoolYear, wantsTransport: true },
  })

  if (existingTransportCount < 40) {
    const studentsToUse: { id: number }[] = []
    const existingStudents = await prisma.student.findMany({
      select: { id: true },
      orderBy: { id: 'asc' },
    })

    for (let i = 0; i < 40; i++) {
      const email = `transport-${i + 1}@ecole.ma`
      let s = existingStudents[i]
      if (!s) {
        s = await prisma.student.upsert({
          where: { email },
          update: {},
          create: {
            email,
            password: studentPassword,
            firstName: `Étudiant`,
            lastName: `Transport ${i + 1}`,
            filiere: 'Collège',
            annee: ['1ère année collège', '2ème année collège', '3ème année collège'][i % 3],
          },
        })
      }
      studentsToUse.push({ id: s.id })
    }

    for (let i = 0; i < 40; i++) {
      const studentId = studentsToUse[i].id
      const address = villesMaroc[i % villesMaroc.length]
      await prisma.studentTransportHebergementChoice.upsert({
        where: {
          studentId_schoolYear: { studentId, schoolYear },
        },
        create: {
          studentId,
          schoolYear,
          wantsTransport: true,
          wantsHebergement: i % 5 === 0,
          address,
        },
        update: {
          wantsTransport: true,
          address,
        },
      })
    }
    console.log('✅ Created/updated 40 demandes de transport (année ' + schoolYear + ')')
  } else {
    console.log('ℹ️  40+ demandes transport déjà présentes, skipping...')
  }

  // ============================================================================
  // 7. APP CONFIG (localisation : pays par défaut pour transport)
  // ============================================================================

  await prisma.appConfig.upsert({
    where: { key: 'defaultCountry' },
    update: {},
    create: { key: 'defaultCountry', value: 'MA' },
  })
  console.log('✅ AppConfig defaultCountry = MA')

  const year = new Date().getFullYear()
  const nextYear = year + 1
  const schoolYearStr = `${year}-${nextYear}`
  await prisma.appConfig.upsert({
    where: { key: 'currentSchoolYear' },
    update: { value: schoolYearStr },
    create: { key: 'currentSchoolYear', value: schoolYearStr },
  })
  console.log('✅ AppConfig currentSchoolYear =', schoolYearStr)

  const defaultAbsenceRules = JSON.stringify([
    { minAbsences: 5, label: 'Avertissement' },
    { minAbsences: 15, label: 'Conseil de discipline' },
  ])
  await prisma.appConfig.upsert({
    where: { key: 'absenceRules' },
    update: { value: defaultAbsenceRules },
    create: { key: 'absenceRules', value: defaultAbsenceRules },
  })
  console.log('✅ AppConfig absenceRules = 5→Avertissement, 15→Conseil de discipline')

  console.log('✨ Seed completed successfully!')
  console.log('\n📋 Comptes de test (même classe 2ème collège A) :')
  console.log('  Admin: admin@ecole.ma / admin123')
  console.log('  Prof: prof@ecole.ma / prof123  → /login (Professeur)')
  console.log('  Élève: adam@ecole.ma / adam123  → /login (Élève)')
  console.log('  Parent: parent.alami@ecole.ma / parent123  → /login (Parents)')
  console.log('  Chauffeur: chauffeur@ecole.ma / chauffeur123  → /driver/login')
  console.log('\n📋 Données remplies : classes, salles, modules/coefficients, notes validées (Maths 2ème collège A),')
  console.log('  messages aux classes, calendrier, attestations, absences du jour, transport, config (pays, année).')
}

main()
  .catch((e) => {
    console.error('❌ Seed failed:', e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
