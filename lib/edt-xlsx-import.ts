/**
 * Import emploi du temps depuis Excel (feuille DATA_COURS)
 * Fichier type : EDT_2026_2027_COURS_OFFICIELS_COMPLEMENTS_CIBLES...
 */

import * as XLSX from 'xlsx'
import type { PrismaClient } from '@prisma/client'

export const EDT_CLASS_DEFS: Record<
  string,
  { name: string; filiere: string; annee: string }
> = {
  '6e A': { name: '6e A', filiere: 'Collège', annee: '1ère année collège' },
  '6e B': { name: '6e B', filiere: 'Collège', annee: '1ère année collège' },
  '5e': { name: '5e', filiere: 'Collège', annee: '2ème année collège' },
  '4e': { name: '4e', filiere: 'Collège', annee: '3ème année collège' },
  '3e': { name: '3e', filiere: 'Collège', annee: '3ème année collège' },
  '2de GT': { name: '2de GT', filiere: 'Lycée', annee: 'Tronc commun Technologique' },
  '1re BCG': { name: '1re BCG', filiere: 'Lycée', annee: '1ère Bac Sciences de la Vie et de la Terre' },
  'Tle BCG': { name: 'Tle BCG', filiere: 'Lycée', annee: '2ème Bac Sciences de la Vie et de la Terre' },
  '1re STMG': { name: '1re STMG', filiere: 'Lycée', annee: '1ère Bac Sciences et Technologies Mécaniques' },
  'Tle STMG': { name: 'Tle STMG', filiere: 'Lycée', annee: '2ème Bac Sciences et Technologies Mécaniques' },
  'Primaire anglais': { name: 'Primaire anglais', filiere: 'Primaire', annee: '4ème année primaire' },
  'Primaire arabe': { name: 'Primaire arabe', filiere: 'Primaire', annee: '4ème année primaire' },
}

const DAY_MAP: Record<string, number> = {
  lundi: 0,
  mardi: 1,
  mercredi: 2,
  jeudi: 3,
  vendredi: 4,
  samedi: 5,
}

export type EdtImportSummary = {
  created: number
  skipped: number
  classes: { name: string; slots: number; classId: number }[]
  warnings: string[]
}

type ProfessorRow = {
  id: number
  firstName: string | null
  lastName: string | null
  email: string | null
}

type ExcelRow = Record<string, unknown>

function normalize(str: string): string {
  return str
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

export function parseEdtTime(raw: unknown): string | null {
  const s = String(raw ?? '').trim().replace('h', ':')
  const m = s.match(/^(\d{1,2}):(\d{2})$/)
  if (!m) return null
  return `${m[1].padStart(2, '0')}:${m[2]}`
}

function subjectLabel(row: ExcelRow): string {
  const matiere = String(row.Matière ?? row['Mati\u00e8re'] ?? '').trim()
  const type = String(row.Type ?? '').trim()
  if (type && type !== 'officiel' && !matiere.includes('(')) {
    return `${matiere} (${type})`
  }
  return matiere
}

function profLabel(row: ExcelRow): string {
  return String(row['Professeur / bloc'] ?? row.Professeur ?? '').trim()
}

export function findProfessorIdForEdt(
  profText: string,
  professors: ProfessorRow[]
): number | null {
  const norm = normalize(profText)
  if (!norm || norm.includes('designer') || norm.includes('a designer') || norm.includes('equipe')) {
    return null
  }

  for (const p of professors) {
    const full = normalize(`${p.firstName ?? ''} ${p.lastName ?? ''}`)
    const rev = normalize(`${p.lastName ?? ''} ${p.firstName ?? ''}`)
    if (full && (norm.includes(full) || full.includes(norm) || norm.includes(rev))) {
      return p.id
    }
    const parts = full.split(' ').filter(Boolean)
    if (parts.length >= 2 && parts.every((pt) => norm.includes(pt))) return p.id
  }

  const aliasTokens: Record<string, string[]> = {
    'fall tahir': ['fall', 'tahir'],
    'mme aude': ['aude'],
    'm badr': ['badr'],
    'saloua dchieche': ['saloua', 'dchieche'],
    'lisa marie frachebois': ['lisa', 'frachebois'],
    'diallo mamadou lamine': ['diallo', 'lamine'],
    'imzil brahim': ['imzil', 'brahim'],
    'carine roulette': ['carine', 'roulette'],
    'bensaleh': ['bensaleh'],
    'harrak': ['harrak'],
    'lakhdar': ['lakhdar'],
    'cherti': ['cherti'],
    'gibson': ['gibson'],
    'mouna': ['mouna'],
    'maiga': ['maiga'],
  }

  for (const [key, tokens] of Object.entries(aliasTokens)) {
    if (!norm.includes(key) && !key.includes(norm)) continue
    for (const p of professors) {
      const full = normalize(`${p.firstName ?? ''} ${p.lastName ?? ''}`)
      if (tokens.every((t) => full.includes(t))) return p.id
    }
  }

  return null
}

function parseWorkbookRows(buffer: Buffer): ExcelRow[] {
  const wb = XLSX.read(buffer, { type: 'buffer' })
  const sheetName = wb.SheetNames.includes('DATA_COURS') ? 'DATA_COURS' : wb.SheetNames[0]
  if (!sheetName) throw new Error('Fichier Excel vide')
  return XLSX.utils.sheet_to_json<ExcelRow>(wb.Sheets[sheetName], { defval: '' })
}

export async function importEdtFromExcelBuffer(
  prisma: PrismaClient,
  buffer: Buffer,
  options?: { dryRun?: boolean }
): Promise<EdtImportSummary> {
  const dryRun = options?.dryRun ?? false
  const rows = parseWorkbookRows(buffer)
  const warnings: string[] = []
  let skipped = 0
  let created = 0

  const professors = await prisma.admin.findMany({
    where: { role: 'PROFESSEUR' },
    select: { id: true, firstName: true, lastName: true, email: true },
  })

  const classIdByExcel = new Map<string, { id: number; name: string }>()
  for (const [excelName, def] of Object.entries(EDT_CLASS_DEFS)) {
    let cls = await prisma.classe.findFirst({ where: { name: def.name } })
    if (!cls && !dryRun) {
      cls = await prisma.classe.create({
        data: {
          name: def.name,
          filiere: def.filiere,
          annee: def.annee,
          capacity: 30,
        },
      })
    } else if (cls && !dryRun && (!cls.annee || !cls.filiere)) {
      cls = await prisma.classe.update({
        where: { id: cls.id },
        data: {
          annee: cls.annee ?? def.annee,
          filiere: cls.filiere ?? def.filiere,
        },
      })
    }
    if (cls) classIdByExcel.set(excelName, { id: cls.id, name: cls.name })
    else if (dryRun) classIdByExcel.set(excelName, { id: -1, name: def.name })
  }

  const slotsByClass = new Map<number, Array<{
    classId: number
    dayOfWeek: number
    startTime: string
    endTime: string
    subject: string
    room: string | null
    professorId: number | null
  }>>()

  for (const row of rows) {
    const excelClass = String(row.Classe ?? '').trim()
    if (!excelClass) continue

    const cls = classIdByExcel.get(excelClass)
    if (!cls) {
      warnings.push(`Classe Excel non mappée : ${excelClass}`)
      skipped++
      continue
    }

    const dayOfWeek = DAY_MAP[normalize(String(row.Jour ?? ''))]
    const startTime = parseEdtTime(row['Début'] ?? row.Debut)
    const endTime = parseEdtTime(row.Fin)
    const subject = subjectLabel(row)

    if (dayOfWeek === undefined || !startTime || !endTime || !subject) {
      warnings.push(`Ligne ignorée (${excelClass}) : données incomplètes`)
      skipped++
      continue
    }

    const slot = {
      classId: cls.id,
      dayOfWeek,
      startTime,
      endTime,
      subject,
      room: null as string | null,
      professorId: findProfessorIdForEdt(profLabel(row), professors),
    }

    if (!slotsByClass.has(cls.id)) slotsByClass.set(cls.id, [])
    slotsByClass.get(cls.id)!.push(slot)
  }

  const classes: EdtImportSummary['classes'] = []

  if (!dryRun) {
    for (const [classId, slots] of slotsByClass) {
      if (classId < 0) continue
      await prisma.classScheduleSlot.deleteMany({ where: { classId } })
      for (const slot of slots) {
        await prisma.classScheduleSlot.create({ data: slot })
        created++
      }
      const name = [...classIdByExcel.values()].find((c) => c.id === classId)?.name ?? String(classId)
      classes.push({ name, slots: slots.length, classId })
    }
  } else {
    for (const [classId, slots] of slotsByClass) {
      const name = [...classIdByExcel.values()].find((c) => c.id === classId)?.name ?? String(classId)
      classes.push({ name, slots: slots.length, classId })
      created += slots.length
    }
  }

  return { created, skipped, classes, warnings }
}
