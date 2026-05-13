import { type Niveau, NIVEAUX, getNiveauForAnnee } from "@/lib/school-levels"

export type ProfessorModuleDetail = { moduleName: string; niveaux: Niveau[] }

function isNiveau(v: unknown): v is Niveau {
  return typeof v === "string" && (NIVEAUX as readonly string[]).includes(v)
}

/** Niveaux valides issus d'un tableau JSON (ordre conservé, sans doublon). */
export function normalizeNiveauxArray(nv: unknown): Niveau[] {
  if (!Array.isArray(nv)) return []
  const out: Niveau[] = []
  const seen = new Set<string>()
  for (const x of nv) {
    if (!isNiveau(x) || seen.has(x)) continue
    seen.add(x)
    out.push(x)
  }
  return out
}

function tryParseDetailArray(raw: unknown): ProfessorModuleDetail[] | null {
  if (raw === null || raw === undefined) return null
  if (!Array.isArray(raw)) return null
  const out: ProfessorModuleDetail[] = []
  for (const item of raw) {
    if (!item || typeof item !== "object") continue
    const o = item as { moduleName?: unknown; niveaux?: unknown }
    const name = String(o.moduleName ?? "").trim()
    if (!name) continue
    let niveaux = normalizeNiveauxArray(o.niveaux)
    if (niveaux.length === 0) niveaux = [...NIVEAUX]
    out.push({ moduleName: name, niveaux })
  }
  return out.length > 0 ? out : null
}

/**
 * Ancien format : chaîne « Matière1, Matière2 ».
 * Si `department` est Primaire / Collège / Lycée, toutes ces matières sont limitées à ce cycle uniquement.
 * Sinon (pas de département cycle), les matières s’appliquent aux trois cycles (comportement historique).
 */
export function entriesFromLegacyModulesString(
  legacy: string | null | undefined,
  department: string | null | undefined = null
): ProfessorModuleDetail[] {
  const d = department?.trim()
  const cycles: Niveau[] =
    d && (NIVEAUX as readonly string[]).includes(d) ? ([d] as Niveau[]) : ([...NIVEAUX] as Niveau[])
  return (legacy ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean)
    .map((moduleName) => ({ moduleName, niveaux: [...cycles] }))
}

/**
 * Détail des matières d'un prof : JSON structuré si présent, sinon chaîne legacy (+ filtre cycle via `department` si défini).
 */
export function normalizeProfessorModulesDetail(
  modulesDetail: unknown,
  legacyModules: string | null | undefined,
  department: string | null | undefined = null
): ProfessorModuleDetail[] {
  const parsed = tryParseDetailArray(modulesDetail)
  if (parsed) return dedupeByModuleName(parsed)
  return dedupeByModuleName(entriesFromLegacyModulesString(legacyModules, department))
}

function dedupeByModuleName(entries: ProfessorModuleDetail[]): ProfessorModuleDetail[] {
  const map = new Map<string, { display: string; niveaux: Set<Niveau> }>()
  for (const e of entries) {
    const key = e.moduleName.trim().toLowerCase()
    if (!key) continue
    const existing = map.get(key)
    if (!existing) {
      map.set(key, { display: e.moduleName.trim(), niveaux: new Set(e.niveaux) })
    } else {
      e.niveaux.forEach((n) => existing.niveaux.add(n))
    }
  }
  return [...map.values()].map(({ display, niveaux }) => ({
    moduleName: display,
    niveaux: [...niveaux],
  }))
}

export function flattenModuleNamesFromDetail(entries: ProfessorModuleDetail[]): string {
  const names = [...new Set(entries.map((e) => e.moduleName.trim()).filter(Boolean))]
  return names.join(", ")
}

export type ProfModulesInput = {
  modules: string | null
  modulesDetail: unknown
  /** Niveau cycle optionnel (Primaire / Collège / Lycée) — filtre les matières legacy sans modulesDetail */
  department?: string | null
}

/**
 * Agrège par nom de matière (insensible à la casse) l'union des cycles où au moins un prof enseigne cette matière.
 */
export function mergeModuleNiveauxFromProfessors(profs: ProfModulesInput[]): Map<string, Set<Niveau>> {
  const acc = new Map<string, Set<Niveau>>()
  for (const p of profs) {
    const entries = normalizeProfessorModulesDetail(p.modulesDetail, p.modules, p.department)
    for (const { moduleName, niveaux } of entries) {
      const key = moduleName.trim().toLowerCase()
      if (!key) continue
      if (!acc.has(key)) acc.set(key, new Set())
      niveaux.forEach((n) => acc.get(key)!.add(n))
    }
  }
  return acc
}

/** Libellé d'affichage (casse du premier enseignant rencontré). */
export function displayNameForModuleKey(
  keyLower: string,
  profs: ProfModulesInput[]
): string {
  for (const p of profs) {
    for (const e of normalizeProfessorModulesDetail(p.modulesDetail, p.modules, p.department)) {
      if (e.moduleName.trim().toLowerCase() === keyLower) return e.moduleName.trim()
    }
  }
  return keyLower
}

export function buildModuleNiveauxRecord(profs: ProfModulesInput[]): Record<string, Niveau[]> {
  const merged = mergeModuleNiveauxFromProfessors(profs)
  const out: Record<string, Niveau[]> = {}
  for (const [key, set] of merged) {
    const label = displayNameForModuleKey(key, profs)
    out[label] = [...set]
  }
  return out
}

export function moduleAllowedForAnnee(
  moduleName: string,
  annee: string,
  merged: Map<string, Set<Niveau>>
): boolean {
  const niveauClasse = getNiveauForAnnee(annee)
  if (!niveauClasse) return false
  const set = merged.get(moduleName.trim().toLowerCase())
  if (!set || set.size === 0) return true
  return set.has(niveauClasse)
}

export function professorTeachesModuleForAnnee(
  prof: ProfModulesInput,
  moduleName: string,
  annee: string | null
): boolean {
  const entries = normalizeProfessorModulesDetail(prof.modulesDetail, prof.modules, prof.department)
  const subj = moduleName.trim()
  if (!subj) return true
  const n = annee ? getNiveauForAnnee(annee) : null
  if (!n) {
    return entries.some((e) => e.moduleName.trim() === subj)
  }
  for (const e of entries) {
    if (e.moduleName.trim() !== subj) continue
    return e.niveaux.includes(n)
  }
  return false
}

/** Résumé court pour la liste du personnel (ex. « Maths (Collège) · FR (Primaire, Collège) »). */
export function formatProfessorModulesSummary(
  modulesDetail: unknown,
  legacyModules: string | null | undefined,
  department: string | null | undefined = null
): string {
  const e = normalizeProfessorModulesDetail(modulesDetail, legacyModules, department)
  if (e.length === 0) return ""
  return e.map((x) => `${x.moduleName} (${x.niveaux.join(", ")})`).join(" · ")
}

/** Résout les cycles d’une matière dans l’objet API (tolère légères différences de casse). */
export function getNiveauxForModuleLabel(
  moduleName: string,
  moduleNiveaux: Record<string, Niveau[]>
): Niveau[] | undefined {
  const direct = moduleNiveaux[moduleName]
  if (direct?.length) return direct
  const low = moduleName.trim().toLowerCase()
  for (const [k, v] of Object.entries(moduleNiveaux)) {
    if (k.trim().toLowerCase() === low && v.length) return v
  }
  return undefined
}
