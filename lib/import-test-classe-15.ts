/**
 * Import du fichier Excel « Donnees-Test-Classe-15 »
 * Cree : classe, salles, profs, parents, eleves, modules, creneaux, notes, paiements.
 */

import * as XLSX from 'xlsx'
import bcrypt from 'bcryptjs'
import type { PrismaClient } from '@prisma/client'

const DAY_MAP: Record<string, number> = {
  lundi: 0,
  mardi: 1,
  mercredi: 2,
  jeudi: 3,
  vendredi: 4,
  samedi: 5,
}

export type TestClasse15ImportSummary = {
  classId: number
  className: string
  roomsCreated: number
  professorsCreated: number
  parentsCreated: number
  studentsCreated: number
  modulesUpserted: number
  slotsCreated: number
  gradesCreated: number
  paymentsCreated: number
  warnings: string[]
}

function normKey(s: string): string {
  return s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim()
}

/** Mappe les libelles Excel (sans accents) vers les valeurs officielles du site */
function normalizeFiliere(raw: string): string {
  const n = normKey(raw)
  if (n.includes('college')) return 'Collège'
  if (n.includes('lycee')) return 'Lycée'
  if (n.includes('primaire')) return 'Primaire'
  return raw.trim() || 'Collège'
}

function normalizeAnnee(raw: string): string {
  const n = normKey(raw)
  if (n.includes('1ere') && n.includes('college')) return '1ère année collège'
  if (n.includes('2eme') && n.includes('college')) return '2ème année collège'
  if (n.includes('3eme') && n.includes('college')) return '3ème année collège'
  return raw.trim() || '1ère année collège'
}

function sheetRows(wb: XLSX.WorkBook, name: string): Record<string, unknown>[] {
  const sheet = wb.Sheets[name]
  if (!sheet) return []
  return XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, { defval: '' })
}

function classVars(rows: Record<string, unknown>[]): Record<string, string> {
  const out: Record<string, string> = {}
  for (const r of rows) {
    const k = String(r['Variable'] ?? '').trim()
    const v = String(r['Valeur a saisir'] ?? '').trim()
    if (k) out[k] = v
  }
  return out
}

function findVar(vars: Record<string, string>, ...needles: string[]): string {
  for (const [k, v] of Object.entries(vars)) {
    const nk = normKey(k)
    if (needles.every((n) => nk.includes(normKey(n)))) return v
  }
  return ''
}

export async function importTestClasse15FromBuffer(
  prisma: PrismaClient,
  buffer: Buffer,
): Promise<TestClasse15ImportSummary> {
  const wb = XLSX.read(buffer, { type: 'buffer', cellDates: false, cellText: true })
  const warnings: string[] = []

  const vars = classVars(sheetRows(wb, 'Classe'))
  const className =
    findVar(vars, 'nom', 'classe') ||
    findVar(vars, 'nom classe') ||
    '6e A Test Manager'
  const filiere = normalizeFiliere(findVar(vars, 'niveau') || findVar(vars, 'filiere') || 'College')
  const annee = normalizeAnnee(findVar(vars, 'annee') || '1ere annee college')
  const capacity = Math.max(1, parseInt(findVar(vars, 'capacite') || '15', 10) || 15)

  // --- Salles ---
  let roomsCreated = 0
  for (const r of sheetRows(wb, 'Salles')) {
    const name = String(r['Nom_salle'] ?? '').trim()
    if (!name) continue
    const zone = String(r['Zone'] ?? '').trim() || null
    const cap = Math.max(1, Number(r['Capacite_places']) || 30)
    const existing = await prisma.room.findFirst({ where: { name, zone } })
    if (existing) {
      await prisma.room.update({ where: { id: existing.id }, data: { capacity: cap } })
    } else {
      try {
        await prisma.room.create({ data: { name, zone, capacity: cap } })
        roomsCreated++
      } catch {
        warnings.push(`Salle non creee (conflit) : ${name}`)
      }
    }
  }

  // --- Classe ---
  let classe = await prisma.classe.findFirst({ where: { name: className } })
  if (!classe) {
    classe = await prisma.classe.create({
      data: {
        name: className,
        filiere,
        annee,
        capacity,
      },
    })
  } else {
    classe = await prisma.classe.update({
      where: { id: classe.id },
      data: { filiere, annee, capacity },
    })
  }

  // --- Professeurs ---
  let professorsCreated = 0
  const profByName = new Map<string, number>()
  for (const r of sheetRows(wb, 'Professeurs')) {
    const firstName = String(r['Prenom'] ?? '').trim()
    const lastName = String(r['Nom'] ?? '').trim()
    const email = String(r['Email'] ?? '').trim().toLowerCase()
    const password = String(r['Mot_de_passe_suggere'] ?? 'ProfTest123!').trim() || 'ProfTest123!'
    const modules = String(r['Matieres_modules'] ?? '').trim()
    const phone = String(r['Telephone'] ?? '').trim() || null
    if (!email || !firstName) continue

    const hash = await bcrypt.hash(password, 10)
    const modulesDetail = modules
      ? [{ moduleName: modules, niveaux: ['Collège'] as const }]
      : undefined

    const existing = await prisma.admin.findUnique({ where: { email } })
    let id: number
    if (existing) {
      await prisma.admin.update({
        where: { id: existing.id },
        data: {
          firstName,
          lastName,
          password: hash,
          role: 'PROFESSEUR',
          isActive: true,
          phone,
          department: 'Collège',
          modules: modules || existing.modules,
          modulesDetail: modulesDetail ?? undefined,
        },
      })
      id = existing.id
    } else {
      const created = await prisma.admin.create({
        data: {
          email,
          password: hash,
          firstName,
          lastName,
          role: 'PROFESSEUR',
          isActive: true,
          phone,
          department: 'Collège',
          modules: modules || null,
          modulesDetail: modulesDetail ?? undefined,
        },
      })
      id = created.id
      professorsCreated++
    }
    profByName.set(normKey(`${firstName} ${lastName}`), id)
    if (modules) profByName.set(normKey(modules), id)

    // Dispos Lundi-Vendredi 08:00-16:00 pour generation auto
    const existingDispo = await prisma.professorDispo.count({ where: { professorId: id } })
    if (existingDispo === 0) {
      const dispos = []
      for (let d = 0; d <= 4; d++) {
        dispos.push({ professorId: id, dayOfWeek: d, startTime: '08:00', endTime: '16:00' })
      }
      await prisma.professorDispo.createMany({ data: dispos })
    }
  }

  // --- Parents ---
  let parentsCreated = 0
  const parentByChild = new Map<string, number>() // "prenom|nom" eleve -> parentId
  for (const r of sheetRows(wb, 'Parents')) {
    const firstName = String(r['Prenom_parent'] ?? '').trim()
    const lastName = String(r['Nom_parent'] ?? '').trim()
    const email = String(r['Email_parent'] ?? '').trim().toLowerCase()
    const password = String(r['Mot_de_passe_suggere'] ?? 'ParentTest123!').trim() || 'ParentTest123!'
    const childFirst = String(r['Eleve_lie_prenom'] ?? '').trim()
    const childLast = String(r['Eleve_lie_nom'] ?? '').trim()
    if (!email) continue
    const hash = await bcrypt.hash(password, 10)
    const existing = await prisma.parent.findUnique({ where: { email } })
    let id: number
    if (existing) {
      await prisma.parent.update({
        where: { id: existing.id },
        data: { firstName, lastName, password: hash },
      })
      id = existing.id
    } else {
      const created = await prisma.parent.create({
        data: { email, password: hash, firstName, lastName },
      })
      id = created.id
      parentsCreated++
    }
    if (childFirst || childLast) {
      parentByChild.set(normKey(`${childFirst}|${childLast}`), id)
    }
  }

  // --- Eleves ---
  let studentsCreated = 0
  const studentByName = new Map<string, number>()
  for (const r of sheetRows(wb, 'Eleves_15')) {
    const firstName = String(r['Prenom'] ?? '').trim()
    const lastName = String(r['Nom'] ?? '').trim()
    const email = String(r['Email'] ?? '').trim().toLowerCase()
    const password = String(r['Mot_de_passe_suggere'] ?? 'password123').trim() || 'password123'
    const city = String(r['Ville'] ?? '').trim() || null
    const phone = String(r['Telephone_parent'] ?? '').trim() || null
    const dobRaw = String(r['Date_naissance'] ?? '').trim()
    if (!email || !firstName) continue

    const parentId = parentByChild.get(normKey(`${firstName}|${lastName}`)) ?? null
    const hash = await bcrypt.hash(password, 10)
    let dateOfBirth: Date | null = null
    if (dobRaw) {
      const d = new Date(dobRaw)
      if (!Number.isNaN(d.getTime())) dateOfBirth = d
    }

    const existing = await prisma.student.findUnique({ where: { email } })
    let id: number
    if (existing) {
      await prisma.student.update({
        where: { id: existing.id },
        data: {
          firstName,
          lastName,
          password: hash,
          filiere,
          annee,
          classId: classe.id,
          parentId,
          city,
          phone,
          dateOfBirth,
        },
      })
      id = existing.id
    } else {
      const created = await prisma.student.create({
        data: {
          email,
          password: hash,
          firstName,
          lastName,
          filiere,
          annee,
          classId: classe.id,
          parentId,
          city,
          phone,
          dateOfBirth,
        },
      })
      id = created.id
      studentsCreated++
    }
    studentByName.set(normKey(`${firstName}|${lastName}`), id)
  }

  // --- Modules ---
  let modulesUpserted = 0
  for (const r of sheetRows(wb, 'Modules')) {
    const moduleName = String(r['Module_matiere'] ?? '').trim()
    if (!moduleName) continue
    const moduleAnnee = normalizeAnnee(String(r['Annee'] ?? annee))
    const coefficient = Math.max(1, Number(r['Coefficient']) || 1)
    const heures = Math.max(1, Number(r['Heures']) || 1)
    const duree = Math.max(1, Number(r['Duree_seance_h']) || 1)
    await prisma.moduleParAnnee.upsert({
      where: { annee_moduleName: { annee: moduleAnnee, moduleName } },
      create: {
        annee: moduleAnnee,
        moduleName,
        coefficient,
        heures,
        dureeSeanceHeures: duree,
      },
      update: { coefficient, heures, dureeSeanceHeures: duree },
    })
    modulesUpserted++

    const profHint = String(r['Prof_suggere'] ?? '').trim()
    const professorId = profHint ? profByName.get(normKey(profHint)) : undefined
    if (professorId) {
      await prisma.moduleGradeConfig.upsert({
        where: {
          professorId_classId_moduleName: {
            professorId,
            classId: classe.id,
            moduleName,
          },
        },
        create: { professorId, classId: classe.id, moduleName, numGrades: 2 },
        update: { numGrades: 2 },
      })
    }
  }

  // --- Creneaux EDT ---
  await prisma.classScheduleSlot.deleteMany({ where: { classId: classe.id } })
  const slotRows = sheetRows(wb, 'Creneaux_EDT')
  const slotsData: {
    classId: number
    dayOfWeek: number
    startTime: string
    endTime: string
    subject: string
    room: string | null
    professorId: number | null
  }[] = []

  for (const r of slotRows) {
    const jour = String(r['Jour'] ?? '').trim()
    const dayOfWeek = DAY_MAP[normKey(jour)]
    const startTime = String(r['Heure_debut'] ?? '').trim()
    const endTime = String(r['Heure_fin'] ?? '').trim()
    const subject = String(r['Matiere'] ?? '').trim()
    const room = String(r['Salle'] ?? '').trim() || null
    const profName = String(r['Professeur'] ?? '').trim()
    if (dayOfWeek === undefined || !startTime || !endTime || !subject) {
      warnings.push(`Creneau ignore : ${jour} ${startTime}-${endTime} ${subject}`)
      continue
    }
    const professorId = profName ? profByName.get(normKey(profName)) ?? null : null
    slotsData.push({
      classId: classe.id,
      dayOfWeek,
      startTime,
      endTime,
      subject,
      room,
      professorId,
    })
  }
  if (slotsData.length) {
    await prisma.classScheduleSlot.createMany({ data: slotsData })
  }

  // --- Notes exemples ---
  let gradesCreated = 0
  for (const r of sheetRows(wb, 'Notes_exemples')) {
    const firstName = String(r['Eleve_prenom'] ?? '').trim()
    const lastName = String(r['Eleve_nom'] ?? '').trim()
    const moduleName = String(r['Module'] ?? '').trim()
    const semRaw = String(r['Semestre'] ?? 'S1').trim().toUpperCase()
    const semester = semRaw.includes('2') ? 2 : 1
    const n1 = Number(r['Note1_sur_20'])
    const n2 = Number(r['Note2_sur_20'])
    const studentId = studentByName.get(normKey(`${firstName}|${lastName}`))
    if (!studentId || !moduleName) continue
    let professorId = profByName.get(normKey(moduleName))
    if (!professorId) {
      const cfg = await prisma.moduleGradeConfig.findFirst({
        where: { classId: classe.id, moduleName },
      })
      professorId = cfg?.professorId
    }
    if (!professorId) {
      warnings.push(`Note ignoree (pas de prof) : ${firstName} ${moduleName}`)
      continue
    }
    for (const [idx, val] of [
      [1, n1],
      [2, n2],
    ] as const) {
      if (Number.isNaN(val)) continue
      try {
        await prisma.studentGrade.upsert({
          where: {
            studentId_professorId_moduleName_semester_gradeIndex: {
              studentId,
              professorId,
              moduleName,
              semester,
              gradeIndex: idx,
            },
          },
          create: {
            studentId,
            professorId,
            moduleName,
            semester,
            gradeIndex: idx,
            value: val,
          },
          update: { value: val },
        })
        gradesCreated++
      } catch {
        warnings.push(`Note non enregistree : ${firstName} ${moduleName} #${idx}`)
      }
    }
  }

  // --- Paiements exemples ---
  let paymentsCreated = 0
  const adminRecorder = await prisma.admin.findFirst({
    where: { role: { in: ['ADMIN', 'SUPER_ADMIN'] } },
    select: { id: true },
  })
  for (const r of sheetRows(wb, 'Paiements_exemples')) {
    const firstName = String(r['Eleve_prenom'] ?? '').trim()
    const lastName = String(r['Eleve_nom'] ?? '').trim()
    const yearMonth = String(r['Mois'] ?? '').trim()
    const amount = Number(r['Montant_DH'])
    const method = String(r['Methode'] ?? 'CASH').trim() || 'CASH'
    const motif = String(r['Motif'] ?? '').trim() || null
    const studentId = studentByName.get(normKey(`${firstName}|${lastName}`))
    if (!studentId || !yearMonth || Number.isNaN(amount)) continue
    try {
      await prisma.studentMonthlyPaymentEntry.create({
        data: {
          studentId,
          yearMonth,
          amount,
          paymentMethod: method,
          motif: motif ?? undefined,
          adminId: adminRecorder?.id ?? null,
        },
      })
      paymentsCreated++
    } catch {
      warnings.push(`Paiement ignore : ${firstName} ${yearMonth}`)
    }
  }

  return {
    classId: classe.id,
    className: classe.name,
    roomsCreated,
    professorsCreated,
    parentsCreated,
    studentsCreated,
    modulesUpserted,
    slotsCreated: slotsData.length,
    gradesCreated,
    paymentsCreated,
    warnings,
  }
}
