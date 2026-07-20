/**
 * Import complet EDT depuis Excel :
 * - classes (DATA_COURS)
 * - modules par année
 * - professeurs (DATA_PROFS + colonne prof)
 * - créneaux emploi du temps
 */

import * as XLSX from 'xlsx'
import bcrypt from 'bcryptjs'
import type { PrismaClient } from '@prisma/client'
import { getNiveauForAnnee, type Niveau } from '@/lib/school-levels'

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

const SKIP_PROF_PATTERNS = [
  'designer',
  'designer',
  'vacataire',
  'equipe eps',
  'professeur fle',
  'professeur maths',
  'professeur snt',
  'professeur ses',
  'professeur musique',
  'prof soutien',
  'a designer',
  'bloc',
]

export type EdtImportSummary = {
  created: number
  skipped: number
  classes: { name: string; slots: number; classId: number }[]
  warnings: string[]
  professorsCreated: number
  professorsMatched: number
  modulesUpserted: number
  classesCreated: number
}

type ExcelRow = Record<string, unknown>

type ProfessorRow = {
  id: number
  firstName: string | null
  lastName: string | null
  email: string | null
  modules: string | null
  modulesDetail: unknown
}

type SlotInput = {
  classId: number
  dayOfWeek: number
  startTime: string
  endTime: string
  subject: string
  room: string | null
  professorId: number | null
}

function normalize(str: string): string {
  return str
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

function slugify(str: string): string {
  return normalize(str).replace(/\s+/g, '.').replace(/[^a-z0-9.]/g, '')
}

/** Lecture tolérante des en-têtes Excel (accents / encodage). */
export function getRowField(row: ExcelRow, ...labels: string[]): unknown {
  for (const label of labels) {
    if (row[label] !== undefined && row[label] !== '') return row[label]
  }
  const keys = Object.keys(row)
  for (const label of labels) {
    const want = normalize(label)
    const key = keys.find((k) => normalize(k) === want)
    if (key && row[key] !== undefined && row[key] !== '') return row[key]
  }
  return undefined
}

export function parseEdtTime(raw: unknown): string | null {
  const s = String(raw ?? '').trim().replace(/h/gi, ':')
  const m = s.match(/^(\d{1,2}):(\d{2})$/)
  if (!m) return null
  return `${m[1].padStart(2, '0')}:${m[2]}`
}

function shouldSkipProfessorName(name: string): boolean {
  const norm = normalize(name)
  if (!norm) return true
  return SKIP_PROF_PATTERNS.some((p) => norm.includes(normalize(p)))
}

function parsePersonName(raw: string): { firstName: string; lastName: string } | null {
  let s = raw.trim()
  if (!s || shouldSkipProfessorName(s)) return null
  s = s.replace(/^M(me|\.)\s+/i, '').replace(/^Prof\.?\s+/i, '').trim()
  const parts = s.split(/\s+/).filter(Boolean)
  if (parts.length === 0) return null
  if (parts.length === 1) return { firstName: parts[0]!, lastName: 'Professeur' }
  return { firstName: parts[0]!, lastName: parts.slice(1).join(' ') }
}

function subjectLabel(row: ExcelRow): string {
  const matiere = String(getRowField(row, 'Matière', 'Matiere') ?? '').trim()
  const type = String(getRowField(row, 'Type') ?? '').trim()
  if (type && type !== 'officiel' && matiere && !matiere.includes('(')) {
    return `${matiere} (${type})`
  }
  return matiere
}

function baseModuleName(row: ExcelRow): string {
  const matiere = String(getRowField(row, 'Matière', 'Matiere') ?? '').trim()
  const base = matiere.split(/[—–-]/)[0]?.trim()
  if (base) return base
  const cat = String(getRowField(row, 'Catégorie', 'Categorie') ?? '').trim()
  return cat || matiere
}

function sessionDurationHours(row: ExcelRow, startTime: string, endTime: string): number {
  const raw = getRowField(row, 'Durée h', 'Duree h', 'Durée', 'Duree')
  const n = Number(raw)
  if (Number.isFinite(n) && n > 0) return Math.min(4, Math.max(1, Math.round(n)))
  const [sh, sm] = startTime.split(':').map(Number)
  const [eh, em] = endTime.split(':').map(Number)
  const mins = eh * 60 + em - (sh * 60 + sm)
  return Math.min(4, Math.max(1, Math.round(mins / 60) || 1))
}

function profLabel(row: ExcelRow): string {
  return String(getRowField(row, 'Professeur / bloc', 'Professeur') ?? '').trim()
}

function resolveClassDef(excelName: string): { name: string; filiere: string; annee: string } {
  if (EDT_CLASS_DEFS[excelName]) return EDT_CLASS_DEFS[excelName]
  const lower = excelName.toLowerCase()
  if (lower.includes('primaire')) {
    return { name: excelName, filiere: 'Primaire', annee: '4ème année primaire' }
  }
  if (lower.includes('tle') || lower.includes('terminale')) {
    return { name: excelName, filiere: 'Lycée', annee: '2ème Bac Sciences de la Vie et de la Terre' }
  }
  if (lower.includes('1re') || lower.includes('1ère')) {
    return { name: excelName, filiere: 'Lycée', annee: '1ère Bac Sciences de la Vie et de la Terre' }
  }
  if (lower.includes('2de') || lower.includes('2nde')) {
    return { name: excelName, filiere: 'Lycée', annee: 'Tronc commun Technologique' }
  }
  if (lower.startsWith('6e')) {
    return { name: excelName, filiere: 'Collège', annee: '1ère année collège' }
  }
  if (lower.startsWith('5e')) {
    return { name: excelName, filiere: 'Collège', annee: '2ème année collège' }
  }
  if (lower.startsWith('4e') || lower.startsWith('3e')) {
    return { name: excelName, filiere: 'Collège', annee: '3ème année collège' }
  }
  return { name: excelName, filiere: 'Collège', annee: '1ère année collège' }
}

function parseWorkbook(buffer: Buffer): { coursRows: ExcelRow[]; profRows: ExcelRow[] } {
  const wb = XLSX.read(buffer, { type: 'buffer', cellDates: false })
  const coursSheet = wb.SheetNames.find((n) => normalize(n) === 'data cours') ?? wb.SheetNames[0]
  const profSheet = wb.SheetNames.find((n) => normalize(n) === 'data profs')
  if (!coursSheet) throw new Error('Feuille DATA_COURS introuvable dans le fichier Excel.')
  const coursRows = XLSX.utils.sheet_to_json<ExcelRow>(wb.Sheets[coursSheet]!, { defval: '' })
  const profRows = profSheet
    ? XLSX.utils.sheet_to_json<ExcelRow>(wb.Sheets[profSheet]!, { defval: '' })
    : []
  return { coursRows, profRows }
}

export function findProfessorIdForEdt(
  profText: string,
  professors: ProfessorRow[],
  byNormName: Map<string, number>
): number | null {
  const norm = normalize(profText)
  if (!norm || shouldSkipProfessorName(profText)) return null

  const fromMap = byNormName.get(norm)
  if (fromMap) return fromMap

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
    bensaleh: ['bensaleh'],
    harrak: ['harrak'],
    lakhdar: ['lakhdar'],
    cherti: ['cherti'],
    gibson: ['gibson'],
    mouna: ['mouna'],
    maiga: ['maiga'],
    'vacataire maths college': ['maths'],
    'vacataire pc college': ['badr'],
    'vacataire pc lycee': ['badr'],
  }

  for (const [key, tokens] of Object.entries(aliasTokens)) {
    if (!norm.includes(key) && !key.includes(norm)) continue
    for (const p of professors) {
      const full = normalize(`${p.firstName ?? ''} ${p.lastName ?? ''}`)
      if (tokens.length === 0) continue
      if (tokens.every((t) => full.includes(t))) return p.id
    }
  }

  return null
}

async function ensureClasses(
  prisma: PrismaClient,
  coursRows: ExcelRow[],
  dryRun: boolean
): Promise<{ map: Map<string, { id: number; name: string; annee: string }>; created: number }> {
  const excelNames = new Set<string>()
  for (const row of coursRows) {
    const n = String(getRowField(row, 'Classe') ?? '').trim()
    if (n) excelNames.add(n)
  }
  for (const k of Object.keys(EDT_CLASS_DEFS)) excelNames.add(k)

  const map = new Map<string, { id: number; name: string; annee: string }>()
  let created = 0

  for (const excelName of excelNames) {
    const def = resolveClassDef(excelName)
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
      created++
    } else if (cls && !dryRun) {
      cls = await prisma.classe.update({
        where: { id: cls.id },
        data: {
          annee: cls.annee ?? def.annee,
          filiere: cls.filiere ?? def.filiere,
        },
      })
    }
    if (cls) map.set(excelName, { id: cls.id, name: cls.name, annee: def.annee })
    else if (dryRun) map.set(excelName, { id: -1, name: def.name, annee: def.annee })
  }

  return { map, created }
}

type ModuleHint = { moduleName: string; niveau: Niveau }

async function ensureProfessors(
  prisma: PrismaClient,
  coursRows: ExcelRow[],
  profRows: ExcelRow[],
  classMap: Map<string, { id: number; name: string; annee: string }>,
  dryRun: boolean
): Promise<{ professors: ProfessorRow[]; created: number; byNormName: Map<string, number> }> {
  const names = new Set<string>()
  const hints = new Map<string, ModuleHint[]>()

  const addHint = (profName: string, row: ExcelRow) => {
    if (!profName || shouldSkipProfessorName(profName)) return
    names.add(profName.trim())
    const excelClass = String(getRowField(row, 'Classe') ?? '').trim()
    const cls = classMap.get(excelClass)
    const niveau = cls ? getNiveauForAnnee(cls.annee) : null
    const moduleName = baseModuleName(row)
    if (!moduleName || !niveau) return
    const list = hints.get(profName.trim()) ?? []
    if (!list.some((h) => h.moduleName === moduleName && h.niveau === niveau)) {
      list.push({ moduleName, niveau })
      hints.set(profName.trim(), list)
    }
  }

  for (const row of coursRows) addHint(profLabel(row), row)
  for (const row of profRows) {
    const p = String(getRowField(row, 'Professeur') ?? '').trim()
    if (p) addHint(p, row)
  }

  let professors = await prisma.admin.findMany({
    where: { role: 'PROFESSEUR' },
    select: { id: true, firstName: true, lastName: true, email: true, modules: true, modulesDetail: true },
  })

  const byNormName = new Map<string, number>()
  for (const p of professors) {
    const full = normalize(`${p.firstName ?? ''} ${p.lastName ?? ''}`)
    if (full) byNormName.set(full, p.id)
  }

  let created = 0
  const defaultPassword = await bcrypt.hash('ChangeMe2026!', 10)

  for (const displayName of names) {
    if (findProfessorIdForEdt(displayName, professors, byNormName)) continue
    const parsed = parsePersonName(displayName)
    if (!parsed) continue
    if (dryRun) {
      created++
      continue
    }

    let email = `${slugify(parsed.firstName)}.${slugify(parsed.lastName)}@edt.botoschool.local`
    let suffix = 1
    while (await prisma.admin.findUnique({ where: { email } })) {
      email = `${slugify(parsed.firstName)}.${slugify(parsed.lastName)}.${suffix}@edt.botoschool.local`
      suffix++
    }

    const moduleHints = hints.get(displayName) ?? []
    const modulesDetail =
      moduleHints.length > 0
        ? moduleHints.map((h) => ({ moduleName: h.moduleName, niveaux: [h.niveau] }))
        : undefined
    const modulesStr =
      moduleHints.length > 0 ? [...new Set(moduleHints.map((h) => h.moduleName))].join(', ') : undefined

    const admin = await prisma.admin.create({
      data: {
        email,
        password: defaultPassword,
        firstName: parsed.firstName,
        lastName: parsed.lastName,
        role: 'PROFESSEUR',
        isActive: true,
        modules: modulesStr,
        ...(modulesDetail ? { modulesDetail: modulesDetail as object } : {}),
      },
      select: { id: true, firstName: true, lastName: true, email: true, modules: true, modulesDetail: true },
    })
    professors.push(admin)
    byNormName.set(normalize(`${admin.firstName ?? ''} ${admin.lastName ?? ''}`), admin.id)
    byNormName.set(normalize(displayName), admin.id)
    created++
  }

  // Enrichir modules des profs existants
  if (!dryRun) {
    for (const [displayName, moduleHints] of hints) {
      const id = findProfessorIdForEdt(displayName, professors, byNormName)
      if (!id || moduleHints.length === 0) continue
      const prof = professors.find((p) => p.id === id)
      if (!prof) continue

      const existing = Array.isArray(prof.modulesDetail)
        ? (prof.modulesDetail as { moduleName: string; niveaux: string[] }[])
        : []
      const merged = [...existing]
      for (const h of moduleHints) {
        const idx = merged.findIndex(
          (m) => normalize(m.moduleName) === normalize(h.moduleName)
        )
        if (idx >= 0) {
          const nv = new Set(merged[idx]!.niveaux)
          nv.add(h.niveau)
          merged[idx] = { moduleName: h.moduleName, niveaux: [...nv] }
        } else {
          merged.push({ moduleName: h.moduleName, niveaux: [h.niveau] })
        }
      }
      const modulesStr = [...new Set(merged.map((m) => m.moduleName))].join(', ')
      await prisma.admin.update({
        where: { id },
        data: { modules: modulesStr, modulesDetail: merged as object },
      })
    }
    professors = await prisma.admin.findMany({
      where: { role: 'PROFESSEUR' },
      select: { id: true, firstName: true, lastName: true, email: true, modules: true, modulesDetail: true },
    })
  }

  return { professors, created, byNormName }
}

async function upsertModulesFromRows(
  prisma: PrismaClient,
  coursRows: ExcelRow[],
  classMap: Map<string, { id: number; name: string; annee: string }>,
  dryRun: boolean
): Promise<number> {
  const counts = new Map<string, { annee: string; moduleName: string; sessions: number; duree: number }>()

  for (const row of coursRows) {
    const excelClass = String(getRowField(row, 'Classe') ?? '').trim()
    const cls = classMap.get(excelClass)
    if (!cls) continue
    const moduleName = baseModuleName(row)
    if (!moduleName) continue
    const startTime = parseEdtTime(getRowField(row, 'Début', 'Debut'))
    const endTime = parseEdtTime(getRowField(row, 'Fin'))
    if (!startTime || !endTime) continue
    const key = `${cls.annee}::${moduleName}`
    const duree = sessionDurationHours(row, startTime, endTime)
    const prev = counts.get(key)
    if (prev) {
      prev.sessions++
      prev.duree = Math.max(prev.duree, duree)
    } else {
      counts.set(key, { annee: cls.annee, moduleName, sessions: 1, duree })
    }
  }

  let upserted = 0
  for (const { annee, moduleName, sessions, duree } of counts.values()) {
    if (dryRun) {
      upserted++
      continue
    }
    await prisma.moduleParAnnee.upsert({
      where: { annee_moduleName: { annee, moduleName } },
      create: {
        annee,
        moduleName,
        coefficient: 1,
        heures: Math.max(1, sessions),
        dureeSeanceHeures: duree,
      },
      update: {
        heures: Math.max(1, sessions),
        dureeSeanceHeures: duree,
      },
    })
    upserted++
  }
  return upserted
}

export async function importEdtFromExcelBuffer(
  prisma: PrismaClient,
  buffer: Buffer,
  options?: { dryRun?: boolean }
): Promise<EdtImportSummary> {
  const dryRun = options?.dryRun ?? false
  const { coursRows, profRows } = parseWorkbook(buffer)
  if (coursRows.length === 0) {
    throw new Error('Aucune ligne de cours trouvée (feuille DATA_COURS vide).')
  }

  const warnings: string[] = []
  let skipped = 0

  const { map: classMap, created: classesCreated } = await ensureClasses(prisma, coursRows, dryRun)
  const { professors, created: professorsCreated, byNormName } = await ensureProfessors(
    prisma,
    coursRows,
    profRows,
    classMap,
    dryRun
  )
  const modulesUpserted = await upsertModulesFromRows(prisma, coursRows, classMap, dryRun)

  const slotsByClass = new Map<number, SlotInput[]>()
  let professorsMatched = 0

  for (const row of coursRows) {
    const excelClass = String(getRowField(row, 'Classe') ?? '').trim()
    if (!excelClass) continue

    const cls = classMap.get(excelClass)
    if (!cls) {
      warnings.push(`Classe Excel non mappée : ${excelClass}`)
      skipped++
      continue
    }

    const dayOfWeek = DAY_MAP[normalize(String(getRowField(row, 'Jour') ?? ''))]
    const startTime = parseEdtTime(getRowField(row, 'Début', 'Debut'))
    const endTime = parseEdtTime(getRowField(row, 'Fin'))
    const subject = subjectLabel(row)

    if (dayOfWeek === undefined || !startTime || !endTime || !subject) {
      warnings.push(`Ligne ignorée (${excelClass}) : jour/horaire/matière manquant`)
      skipped++
      continue
    }

    const professorId = findProfessorIdForEdt(profLabel(row), professors, byNormName)
    if (professorId) professorsMatched++

    const slot: SlotInput = {
      classId: cls.id,
      dayOfWeek,
      startTime,
      endTime,
      subject,
      room: null,
      professorId,
    }

    if (!slotsByClass.has(cls.id)) slotsByClass.set(cls.id, [])
    slotsByClass.get(cls.id)!.push(slot)
  }

  let created = 0
  const classes: EdtImportSummary['classes'] = []

  if (!dryRun) {
    for (const [classId, slots] of slotsByClass) {
      if (classId < 0 || slots.length === 0) continue
      await prisma.classScheduleSlot.deleteMany({ where: { classId } })
      await prisma.classScheduleSlot.createMany({ data: slots })
      created += slots.length
      const name = [...classMap.values()].find((c) => c.id === classId)?.name ?? String(classId)
      classes.push({ name, slots: slots.length, classId })
    }
  } else {
    for (const [classId, slots] of slotsByClass) {
      const name = [...classMap.values()].find((c) => c.id === classId)?.name ?? String(classId)
      classes.push({ name, slots: slots.length, classId })
      created += slots.length
    }
  }

  return {
    created,
    skipped,
    classes,
    warnings,
    professorsCreated,
    professorsMatched,
    modulesUpserted,
    classesCreated,
  }
}
