/**
 * Import complet EDT depuis Excel :
 * - format DATA_COURS (+ DATA_PROFS)
 * - format grille « Emploi du temps » (+ « Professeurs »)
 * Crée classes (avec filière Collège/Lycée/Primaire), modules, professeurs, créneaux.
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
  'a designer',
  'designer',
  'equipe eps',
  'professeur fle',
  'professeur maths',
  'professeur snt',
  'professeur ses',
  'professeur musique',
  'prof soutien',
]

const SKIP_CELL_PATTERNS = [
  'recreation',
  'pause dejeuner',
  'pause',
  'dejeuner',
]

export type EdtImportSummary = {
  created: number
  skipped: number
  classes: { name: string; slots: number; classId: number; filiere?: string }[]
  warnings: string[]
  professorsCreated: number
  professorsMatched: number
  modulesUpserted: number
  classesCreated: number
  roomsCreated: number
  format?: string
}

type ExcelRow = Record<string, unknown>

/** Ligne de cours normalisée (commun aux 2 formats Excel) */
type CourseRow = {
  classe: string
  jour: string
  debut: string
  fin: string
  matiere: string
  professeur: string
  salle: string | null
  type?: string
  dureeH?: number
}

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
  const s = String(raw ?? '')
    .trim()
    .replace(/h/gi, ':')
    .replace(/\./g, ':')
  const m = s.match(/^(\d{1,2}):(\d{2})$/)
  if (!m) return null
  return `${m[1].padStart(2, '0')}:${m[2]}`
}

function parseTimeRange(raw: unknown): { start: string; end: string } | null {
  const s = String(raw ?? '').trim()
  const m = s.match(/(\d{1,2})\s*[:hH]\s*(\d{2})\s*[–—\-]\s*(\d{1,2})\s*[:hH]\s*(\d{2})/)
  if (!m) return null
  return {
    start: `${m[1].padStart(2, '0')}:${m[2]}`,
    end: `${m[3].padStart(2, '0')}:${m[4]}`,
  }
}

function shouldSkipProfessorName(name: string): boolean {
  const norm = normalize(name)
  if (!norm) return true
  return SKIP_PROF_PATTERNS.some((p) => norm.includes(normalize(p)))
}

function shouldSkipCell(text: string): boolean {
  const norm = normalize(text)
  if (!norm) return true
  return SKIP_CELL_PATTERNS.some((p) => norm.includes(p) || norm === p)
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

/** Parse cellule grille : Matière / Prof / Salle (séparés par sauts de ligne) */
function parseGridCell(raw: unknown): { matiere: string; professeur: string; salle: string | null } | null {
  const text = String(raw ?? '').trim()
  if (!text || shouldSkipCell(text)) return null
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean)
  if (lines.length === 0) return null
  const matiere = lines[0]!
  if (shouldSkipCell(matiere)) return null
  let professeur = ''
  let salle: string | null = null
  for (let i = 1; i < lines.length; i++) {
    const line = lines[i]!
    const n = normalize(line)
    if (n.startsWith('salle') || n.startsWith('labo') || n.startsWith('terrain') || n.startsWith('amphi')) {
      salle = line
    } else if (!professeur && (n.startsWith('m ') || n.startsWith('mme ') || n.startsWith('m.') || /^[a-z]/i.test(line))) {
      professeur = line
    } else if (!salle) {
      salle = line
    }
  }
  return { matiere, professeur, salle }
}

/**
 * Classe Excel → { name, filiere (Primaire|Collège|Lycée), annee }
 * Ex. « 6e A » / « college » → filiere Collège
 */
export function resolveClassDef(excelName: string): { name: string; filiere: string; annee: string } {
  const cleaned = excelName.replace(/^classe\s*:\s*/i, '').trim()
  if (EDT_CLASS_DEFS[cleaned]) return EDT_CLASS_DEFS[cleaned]

  const lower = normalize(cleaned)

  if (lower.includes('primaire') || lower.includes('cp') || lower.includes('ce1') || lower.includes('ce2') || lower.includes('cm1') || lower.includes('cm2')) {
    return { name: cleaned, filiere: 'Primaire', annee: '4ème année primaire' }
  }

  if (
    lower.includes('college') ||
    lower.includes('6e') ||
    lower.includes('5e') ||
    lower.includes('4e') ||
    lower.includes('3e') ||
    lower.includes('6eme') ||
    lower.includes('5eme') ||
    lower.includes('4eme') ||
    lower.includes('3eme')
  ) {
    let annee = '1ère année collège'
    if (lower.includes('5e') || lower.includes('5eme') || lower.includes('2eme annee college') || lower.includes('2e annee')) {
      annee = '2ème année collège'
    } else if (lower.includes('4e') || lower.includes('3e') || lower.includes('4eme') || lower.includes('3eme')) {
      annee = '3ème année collège'
    }
    if (lower.startsWith('5e') || lower.includes(' 5e')) annee = '2ème année collège'
    if (lower.startsWith('4e') || lower.startsWith('3e') || lower.includes(' 4e') || lower.includes(' 3e')) {
      annee = '3ème année collège'
    }
    return { name: cleaned, filiere: 'Collège', annee }
  }

  if (
    lower.includes('lycee') ||
    lower.includes('2de') ||
    lower.includes('2nde') ||
    lower.includes('1re') ||
    lower.includes('1ere') ||
    lower.includes('tle') ||
    lower.includes('terminale') ||
    lower.includes('bac')
  ) {
    if (lower.includes('tle') || lower.includes('terminale') || lower.includes('2eme bac') || lower.includes('2e bac')) {
      return { name: cleaned, filiere: 'Lycée', annee: '2ème Bac Sciences de la Vie et de la Terre' }
    }
    if (lower.includes('1re') || lower.includes('1ere') || lower.includes('1ere bac')) {
      return { name: cleaned, filiere: 'Lycée', annee: '1ère Bac Sciences de la Vie et de la Terre' }
    }
    return { name: cleaned, filiere: 'Lycée', annee: 'Tronc commun Technologique' }
  }

  // Défaut collège si nom scolaire ambigu
  return { name: cleaned, filiere: 'Collège', annee: '1ère année collège' }
}

function extractClassNameFromGrid(matrix: unknown[][]): string | null {
  for (const row of matrix) {
    for (const cell of row) {
      const s = String(cell ?? '')
      const m = s.match(/classe\s*:\s*(.+)/i)
      if (m?.[1]) return m[1].trim()
    }
  }
  return null
}

function parseDataCoursFormat(wb: XLSX.WorkBook): { courses: CourseRow[]; profHints: CourseRow[]; format: string } {
  const coursSheet =
    wb.SheetNames.find((n) => normalize(n) === 'data cours') ??
    wb.SheetNames.find((n) => normalize(n).includes('data cours'))
  if (!coursSheet) throw new Error('Feuille DATA_COURS introuvable')

  const rows = XLSX.utils.sheet_to_json<ExcelRow>(wb.Sheets[coursSheet]!, { defval: '' })
  const courses: CourseRow[] = []
  for (const row of rows) {
    const classe = String(getRowField(row, 'Classe') ?? '').trim()
    const jour = String(getRowField(row, 'Jour') ?? '').trim()
    const debut = String(getRowField(row, 'Début', 'Debut') ?? '').trim()
    const fin = String(getRowField(row, 'Fin') ?? '').trim()
    const matiere = String(getRowField(row, 'Matière', 'Matiere') ?? '').trim()
    const professeur = String(getRowField(row, 'Professeur / bloc', 'Professeur') ?? '').trim()
    const type = String(getRowField(row, 'Type') ?? '').trim()
    if (!classe || !matiere) continue
    courses.push({ classe, jour, debut, fin, matiere, professeur, salle: null, type })
  }

  const profSheet = wb.SheetNames.find((n) => normalize(n) === 'data profs')
  const profHints: CourseRow[] = []
  if (profSheet) {
    const profRows = XLSX.utils.sheet_to_json<ExcelRow>(wb.Sheets[profSheet]!, { defval: '' })
    for (const row of profRows) {
      const professeur = String(getRowField(row, 'Professeur') ?? '').trim()
      const matiere = String(getRowField(row, 'Matière', 'Matiere') ?? '').trim()
      const classe = String(getRowField(row, 'Classe') ?? '').trim()
      if (!professeur) continue
      profHints.push({
        classe,
        jour: String(getRowField(row, 'Jour') ?? ''),
        debut: String(getRowField(row, 'Début', 'Debut') ?? ''),
        fin: String(getRowField(row, 'Fin') ?? ''),
        matiere,
        professeur,
        salle: null,
      })
    }
  }

  return { courses, profHints, format: 'DATA_COURS' }
}

function parseGridFormat(wb: XLSX.WorkBook): { courses: CourseRow[]; profHints: CourseRow[]; format: string } {
  const sheetName =
    wb.SheetNames.find((n) => normalize(n).includes('emploi')) ??
    wb.SheetNames.find((n) => sheetLooksLikeGrid(wb, n)) ??
    wb.SheetNames[0]
  if (!sheetName) throw new Error('Aucune feuille emploi du temps trouvée')

  const matrix = XLSX.utils.sheet_to_json<unknown[]>(wb.Sheets[sheetName]!, {
    header: 1,
    defval: '',
    raw: false,
  }) as unknown[][]

  const className = extractClassNameFromGrid(matrix)
  if (!className) {
    throw new Error(
      `Groupe introuvable dans la feuille « ${sheetName} ». Ajoutez une cellule du type « Classe : 6e A ».`
    )
  }

  // Trouver la ligne d'en-têtes jours (Horaires | Lundi | Mardi | ...)
  let headerRowIdx = -1
  for (let i = 0; i < matrix.length; i++) {
    const cells = (matrix[i] ?? []).map((c) => normalize(String(c ?? '')))
    const dayCount = cells.filter((c) => DAY_MAP[c] !== undefined).length
    if (dayCount >= 3 || (cells.some((c) => c === 'lundi') && cells.some((c) => c.includes('horaire')))) {
      headerRowIdx = i
      break
    }
  }
  if (headerRowIdx < 0) {
    throw new Error(
      `En-tête des jours introuvable dans « ${sheetName} ». Attendu : Horaires | Lundi | Mardi | Mercredi | Jeudi | Vendredi.`
    )
  }

  const header = (matrix[headerRowIdx] ?? []).map((c) => String(c ?? '').trim())
  const dayCols: { col: number; day: string }[] = []
  header.forEach((h, col) => {
    const n = normalize(h)
    if (DAY_MAP[n] !== undefined) dayCols.push({ col, day: h })
  })
  if (dayCols.length === 0) throw new Error('Colonnes de jours introuvables.')

  const courses: CourseRow[] = []
  for (let r = headerRowIdx + 1; r < matrix.length; r++) {
    const row = matrix[r] ?? []
    const range = parseTimeRange(row[0])
    if (!range) continue

    for (const { col, day } of dayCols) {
      const parsed = parseGridCell(row[col])
      if (!parsed) continue
      courses.push({
        classe: className,
        jour: day,
        debut: range.start,
        fin: range.end,
        matiere: parsed.matiere,
        professeur: parsed.professeur,
        salle: parsed.salle,
      })
    }
  }

  // Feuille Professeurs (liste)
  const profHints: CourseRow[] = []
  const profSheet = wb.SheetNames.find((n) => normalize(n).includes('professeur'))
  if (profSheet) {
    const raw = XLSX.utils.sheet_to_json<unknown[]>(wb.Sheets[profSheet]!, {
      header: 1,
      defval: '',
      raw: false,
    }) as unknown[][]
    let start = 0
    for (let i = 0; i < raw.length; i++) {
      const cells = (raw[i] ?? []).map((c) => normalize(String(c ?? '')))
      if (cells.some((c) => c === 'professeur' || c === 'matiere')) {
        start = i + 1
        break
      }
    }
    for (let i = start; i < raw.length; i++) {
      const row = raw[i] ?? []
      // N°, Professeur, Matière, Salle, Email
      const professeur = String(row[1] ?? '').trim()
      const matiere = String(row[2] ?? '').trim()
      const salle = String(row[3] ?? '').trim() || null
      if (!professeur || /^\d+$/.test(professeur)) continue
      if (normalize(professeur) === 'professeur') continue
      profHints.push({
        classe: className,
        jour: '',
        debut: '',
        fin: '',
        matiere,
        professeur,
        salle,
      })
    }
  }

  return { courses, profHints, format: 'GRILLE_EMPLOI' }
}

function sheetLooksLikeDataCours(wb: XLSX.WorkBook, sheetName: string): boolean {
  const rows = XLSX.utils.sheet_to_json<ExcelRow>(wb.Sheets[sheetName]!, { defval: '' })
  if (rows.length === 0) return false
  const keys = Object.keys(rows[0] ?? {}).map((k) => normalize(k))
  return keys.includes('classe') && (keys.includes('jour') || keys.includes('debut') || keys.includes('matiere'))
}

function sheetLooksLikeGrid(wb: XLSX.WorkBook, sheetName: string): boolean {
  const matrix = XLSX.utils.sheet_to_json<unknown[]>(wb.Sheets[sheetName]!, {
    header: 1,
    defval: '',
    raw: false,
  }) as unknown[][]
  for (let i = 0; i < Math.min(matrix.length, 25); i++) {
    const cells = (matrix[i] ?? []).map((c) => normalize(String(c ?? '')))
    const hasLundi = cells.some((c) => c === 'lundi')
    const hasHoraires = cells.some((c) => c.includes('horaire'))
    // Grille : ligne avec Horaires + Lundi, ou plusieurs jours côte à côte
    const dayCount = cells.filter((c) => DAY_MAP[c] !== undefined).length
    if (hasLundi && (hasHoraires || dayCount >= 3)) return true
  }
  return false
}

function detectWorkbookFormat(wb: XLSX.WorkBook): 'DATA_COURS' | 'GRILLE_EMPLOI' {
  // 1) Feuille nommée DATA_COURS avec bonnes colonnes → priorité
  const dataCoursName = wb.SheetNames.find((n) => {
    const nn = normalize(n)
    return nn === 'data cours' || nn.includes('data cours')
  })
  if (dataCoursName && sheetLooksLikeDataCours(wb, dataCoursName)) return 'DATA_COURS'

  // 2) Feuille « Emploi du temps » / grille Horaires × jours
  const gridCandidate =
    wb.SheetNames.find((n) => normalize(n).includes('emploi')) ??
    wb.SheetNames.find((n) => normalize(n) === 'edt' || normalize(n).startsWith('edt ')) ??
    wb.SheetNames.find((n) => sheetLooksLikeGrid(wb, n))

  if (gridCandidate && sheetLooksLikeGrid(wb, gridCandidate)) return 'GRILLE_EMPLOI'

  // 3) Fallback contenu
  for (const name of wb.SheetNames) {
    if (sheetLooksLikeDataCours(wb, name)) return 'DATA_COURS'
  }
  for (const name of wb.SheetNames) {
    if (sheetLooksLikeGrid(wb, name)) return 'GRILLE_EMPLOI'
  }

  throw new Error(
    `Format Excel non reconnu. Feuilles trouvées : ${wb.SheetNames.join(', ')}. ` +
      `Attendu : DATA_COURS (colonnes Classe/Jour/Début/Fin/Matière) ou grille « Emploi du temps » (Horaires × Lundi…Vendredi, cellule « Classe : 6e A »).`
  )
}

function parseWorkbook(buffer: Buffer): { courses: CourseRow[]; profHints: CourseRow[]; format: string } {
  const wb = XLSX.read(buffer, { type: 'buffer', cellDates: false, cellText: true })
  if (!wb.SheetNames.length) throw new Error('Fichier Excel vide (aucune feuille).')

  const format = detectWorkbookFormat(wb)
  if (format === 'DATA_COURS') return parseDataCoursFormat(wb)
  return parseGridFormat(wb)
}

/** Aperçu sans base de données (debug / tests) */
export function previewEdtExcelBuffer(buffer: Buffer): {
  format: string
  courseCount: number
  classes: string[]
  sample: CourseRow[]
} {
  const { courses, format } = parseWorkbook(buffer)
  return {
    format,
    courseCount: courses.length,
    classes: [...new Set(courses.map((c) => c.classe))],
    sample: courses.slice(0, 3),
  }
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

  // Sans préfixe Mme / M.
  const stripped = normalize(profText.replace(/^M(me|\.)\s+/i, ''))
  if (byNormName.get(stripped)) return byNormName.get(stripped)!

  for (const p of professors) {
    const full = normalize(`${p.firstName ?? ''} ${p.lastName ?? ''}`)
    const rev = normalize(`${p.lastName ?? ''} ${p.firstName ?? ''}`)
    if (full && (norm.includes(full) || full.includes(norm) || stripped.includes(full) || full.includes(stripped) || norm.includes(rev))) {
      return p.id
    }
    const parts = full.split(' ').filter(Boolean)
    if (parts.length >= 2 && parts.every((pt) => norm.includes(pt) || stripped.includes(pt))) return p.id
  }

  return null
}

async function ensureClasses(
  prisma: PrismaClient,
  courses: CourseRow[],
  dryRun: boolean
): Promise<{ map: Map<string, { id: number; name: string; annee: string; filiere: string }>; created: number }> {
  const excelNames = new Set<string>()
  for (const row of courses) {
    if (row.classe.trim()) excelNames.add(row.classe.trim())
  }

  const map = new Map<string, { id: number; name: string; annee: string; filiere: string }>()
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
      // Toujours aligner filière / année (ex. Collège pour 6e)
      cls = await prisma.classe.update({
        where: { id: cls.id },
        data: {
          annee: def.annee,
          filiere: def.filiere,
        },
      })
    }
    if (cls) {
      map.set(excelName, { id: cls.id, name: cls.name, annee: def.annee, filiere: def.filiere })
    } else if (dryRun) {
      map.set(excelName, { id: -1, name: def.name, annee: def.annee, filiere: def.filiere })
    }
  }

  return { map, created }
}

type ModuleHint = { moduleName: string; niveau: Niveau }

async function ensureProfessors(
  prisma: PrismaClient,
  courses: CourseRow[],
  profHints: CourseRow[],
  classMap: Map<string, { id: number; name: string; annee: string; filiere: string }>,
  dryRun: boolean
): Promise<{ professors: ProfessorRow[]; created: number; byNormName: Map<string, number> }> {
  const names = new Set<string>()
  const hints = new Map<string, ModuleHint[]>()

  const addHint = (profName: string, matiere: string, excelClass: string) => {
    if (!profName || shouldSkipProfessorName(profName)) return
    names.add(profName.trim())
    const cls = classMap.get(excelClass)
    const niveau = cls ? getNiveauForAnnee(cls.annee) : ('Collège' as Niveau)
    const moduleName = matiere.split(/[—–-]/)[0]?.trim() || matiere
    if (!moduleName || !niveau) return
    const list = hints.get(profName.trim()) ?? []
    if (!list.some((h) => h.moduleName === moduleName && h.niveau === niveau)) {
      list.push({ moduleName, niveau })
      hints.set(profName.trim(), list)
    }
  }

  for (const row of courses) addHint(row.professeur, row.matiere, row.classe)
  for (const row of profHints) {
    addHint(row.professeur, row.matiere, row.classe || [...classMap.keys()][0] || '')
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
        department: moduleHints[0]?.niveau ?? 'Collège',
        modules: modulesStr,
        ...(modulesDetail ? { modulesDetail: modulesDetail as object } : {}),
      },
      select: { id: true, firstName: true, lastName: true, email: true, modules: true, modulesDetail: true },
    })
    professors.push(admin)
    byNormName.set(normalize(`${admin.firstName ?? ''} ${admin.lastName ?? ''}`), admin.id)
    byNormName.set(normalize(displayName), admin.id)
    byNormName.set(normalize(displayName.replace(/^M(me|\.)\s+/i, '')), admin.id)
    created++
  }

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
        const idx = merged.findIndex((m) => normalize(m.moduleName) === normalize(h.moduleName))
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

async function upsertModulesFromCourses(
  prisma: PrismaClient,
  courses: CourseRow[],
  classMap: Map<string, { id: number; name: string; annee: string; filiere: string }>,
  dryRun: boolean
): Promise<number> {
  const counts = new Map<string, { annee: string; moduleName: string; sessions: number; duree: number }>()

  for (const row of courses) {
    const cls = classMap.get(row.classe)
    if (!cls) continue
    const moduleName = row.matiere.split(/[—–-]/)[0]?.trim() || row.matiere
    if (!moduleName) continue
    const startTime = parseEdtTime(row.debut) ?? parseTimeRange(`${row.debut}-${row.fin}`)?.start
    const endTime = parseEdtTime(row.fin) ?? parseTimeRange(`${row.debut}-${row.fin}`)?.end
    if (!startTime || !endTime) continue
    const [sh, sm] = startTime.split(':').map(Number)
    const [eh, em] = endTime.split(':').map(Number)
    const duree = Math.min(4, Math.max(1, Math.round((eh * 60 + em - (sh * 60 + sm)) / 60) || 1))
    const key = `${cls.annee}::${moduleName}`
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

async function ensureRooms(
  prisma: PrismaClient,
  courses: CourseRow[],
  profHints: CourseRow[],
  dryRun: boolean
): Promise<number> {
  if (dryRun) return 0
  const rooms = new Set<string>()
  for (const c of courses) {
    if (c.salle?.trim()) rooms.add(c.salle.trim())
  }
  for (const row of profHints) {
    if (row.salle?.trim()) rooms.add(row.salle.trim())
  }
  let created = 0
  for (const name of rooms) {
    const existing = await prisma.room.findFirst({ where: { name, zone: null } })
    if (!existing) {
      try {
        await prisma.room.create({ data: { name, zone: null, capacity: 30 } })
        created++
      } catch {
        // unique constraint / déjà existant avec zone
      }
    }
  }
  return created
}

export async function importEdtFromExcelBuffer(
  prisma: PrismaClient,
  buffer: Buffer,
  options?: { dryRun?: boolean }
): Promise<EdtImportSummary> {
  const dryRun = options?.dryRun ?? false
  const { courses, profHints, format } = parseWorkbook(buffer)
  if (courses.length === 0) {
    throw new Error(
      'Aucun créneau trouvé. Formats acceptés : feuille DATA_COURS, ou grille « Emploi du temps » (Horaires × Lundi…Vendredi).'
    )
  }

  const warnings: string[] = []
  let skipped = 0

  const { map: classMap, created: classesCreated } = await ensureClasses(prisma, courses, dryRun)
  const { professors, created: professorsCreated, byNormName } = await ensureProfessors(
    prisma,
    courses,
    profHints,
    classMap,
    dryRun
  )
  const modulesUpserted = await upsertModulesFromCourses(prisma, courses, classMap, dryRun)
  const roomsCreated = await ensureRooms(prisma, courses, profHints, dryRun)

  const slotsByClass = new Map<number, SlotInput[]>()
  let professorsMatched = 0

  for (const row of courses) {
    const cls = classMap.get(row.classe)
    if (!cls) {
      warnings.push(`Classe Excel non mappée : ${row.classe}`)
      skipped++
      continue
    }

    const dayOfWeek = DAY_MAP[normalize(row.jour)]
    let startTime = parseEdtTime(row.debut)
    let endTime = parseEdtTime(row.fin)
    if ((!startTime || !endTime) && row.debut.includes('–')) {
      const range = parseTimeRange(row.debut)
      if (range) {
        startTime = range.start
        endTime = range.end
      }
    }
    const subject =
      row.type && row.type !== 'officiel' && !row.matiere.includes('(')
        ? `${row.matiere} (${row.type})`
        : row.matiere

    if (dayOfWeek === undefined || !startTime || !endTime || !subject) {
      warnings.push(`Ligne ignorée (${row.classe}) : jour/horaire/matière manquant`)
      skipped++
      continue
    }

    const professorId = findProfessorIdForEdt(row.professeur, professors, byNormName)
    if (professorId) professorsMatched++

    const slot: SlotInput = {
      classId: cls.id,
      dayOfWeek,
      startTime,
      endTime,
      subject,
      room: row.salle,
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
      const existingCentre = await prisma.classe.findUnique({ where: { id: classId }, select: { subjectId: true } })
      if (existingCentre?.subjectId) throw new Error("Ce groupe appartient au centre : utilisez la gestion de planning du groupe pour préserver les contrôles de conflits.")
      await prisma.classScheduleSlot.deleteMany({ where: { classId } })
      await prisma.classScheduleSlot.createMany({ data: slots })
      created += slots.length
      const info = [...classMap.values()].find((c) => c.id === classId)
      classes.push({
        name: info?.name ?? String(classId),
        slots: slots.length,
        classId,
        filiere: info?.filiere,
      })
    }
  } else {
    for (const [classId, slots] of slotsByClass) {
      const info = [...classMap.values()].find((c) => c.id === classId)
      classes.push({
        name: info?.name ?? String(classId),
        slots: slots.length,
        classId,
        filiere: info?.filiere,
      })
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
    roomsCreated,
    format,
  }
}
