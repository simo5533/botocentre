/**
 * Extraire niveau / année / capacité / nom d’une phrase admin (« crée classe 2ème collège »).
 */
import { ANNEE_PAR_NIVEAU, getNiveauForAnnee, NIVEAUX, TOUTES_ANNEES, type Niveau } from "@/lib/school-levels"

export type ClassSpec = {
  filiere?: Niveau
  annee?: string
  name?: string
  capacity?: number
}

export function foldFr(s: string): string {
  return s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/['’]/g, " ")
    .replace(/[^a-z0-9]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
}

export function normalizeNiveau(raw: string | null | undefined): Niveau | null {
  if (!raw?.trim()) return null
  const t = raw.trim()
  if ((NIVEAUX as readonly string[]).includes(t)) return t as Niveau
  if (/ابتدائي|primary/i.test(t)) return "Primaire"
  if (/إعدادي|اعدادي|middle\s*school/i.test(t)) return "Collège"
  if (/ثانوي|secondary|high\s*school/i.test(t)) return "Lycée"
  const f = foldFr(t)
  if (/\bprimair|\bprimary\b/.test(f)) return "Primaire"
  if (/\bcoll[e]?ge|\bcolege\b|\bcollegial\b|\bmiddle\s*school\b/.test(f)) return "Collège"
  if (/\blycee|\bqualifiant\b|\bhigh\s*school\b/.test(f)) return "Lycée"
  return null
}

/** « 2eme college » / libellé officiel → année canonique. */
export function resolveAnneeLabel(raw: string | null | undefined, filiereHint?: Niveau | null): string | null {
  if (!raw?.trim()) return null
  const t = raw.trim()
  if (TOUTES_ANNEES.includes(t)) return t
  const f = foldFr(t)

  const sorted = [...TOUTES_ANNEES].sort((a, b) => foldFr(b).length - foldFr(a).length)
  for (const a of sorted) {
    const fa = foldFr(a)
    if (f === fa || f.includes(fa)) return a
  }

  if (/tronc commun/.test(f) || /\btc\b/.test(f)) {
    if (/lettre/.test(f)) return "Tronc commun Lettres et Sciences Humaines"
    if (/techno/.test(f)) return "Tronc commun Technologique"
    if (/pro/.test(f)) return "Tronc commun Professionnel"
    return "Tronc commun Sciences"
  }

  const ordinalWords: Record<string, number> = {
    premier: 1,
    premiere: 1,
    first: 1,
    "1er": 1,
    "1ere": 1,
    "1eme": 1,
    "1st": 1,
    deuxieme: 2,
    second: 2,
    seconde: 2,
    "2eme": 2,
    "2nd": 2,
    troisieme: 3,
    third: 3,
    "3eme": 3,
    "3rd": 3,
    quatrieme: 4,
    fourth: 4,
    "4eme": 4,
    "4th": 4,
    cinquieme: 5,
    fifth: 5,
    "5eme": 5,
    "5th": 5,
    sixieme: 6,
    sixth: 6,
    "6eme": 6,
    "6th": 6,
  }
  for (const [word, n] of Object.entries(ordinalWords)) {
    if (!new RegExp(`\\b${word}\\b`).test(f)) continue
    const cycle =
      normalizeNiveau(raw) ||
      filiereHint ||
      (/\b(primaire|college|lycee|primary|middle\s*school|high\s*school)\b/.test(f)
        ? normalizeNiveau(f.match(/\b(primaire|college|lycee|primary|middle\s*school|high\s*school)\b/)?.[1] ?? "")
        : null) ||
      (/(?:ابتدائي|إعدادي|اعدادي|ثانوي)/.test(t)
        ? normalizeNiveau(t.match(/(?:ابتدائي|إعدادي|اعدادي|ثانوي)/)?.[0] ?? "")
        : null)
    if (cycle === "Primaire" && n >= 1 && n <= 6) return ANNEE_PAR_NIVEAU.Primaire[n - 1] ?? null
    if (cycle === "Collège" && n >= 1 && n <= 3) return ANNEE_PAR_NIVEAU.Collège[n - 1] ?? null
    break
  }

  if (/الاولى|الأولى|الاول|الأول/.test(t)) {
    const cycle = normalizeNiveau(t) || filiereHint
    if (cycle === "Collège") return ANNEE_PAR_NIVEAU.Collège[0] ?? null
    if (cycle === "Primaire") return ANNEE_PAR_NIVEAU.Primaire[0] ?? null
  }
  if (/الثان(?:ي|ية)|الثاني/.test(t)) {
    const cycle = normalizeNiveau(t) || filiereHint
    if (cycle === "Collège") return ANNEE_PAR_NIVEAU.Collège[1] ?? null
    if (cycle === "Primaire") return ANNEE_PAR_NIVEAU.Primaire[1] ?? null
  }
  if (/الثالث(?:ة|)|الثالث/.test(t)) {
    const cycle = normalizeNiveau(t) || filiereHint
    if (cycle === "Collège") return ANNEE_PAR_NIVEAU.Collège[2] ?? null
    if (cycle === "Primaire") return ANNEE_PAR_NIVEAU.Primaire[2] ?? null
  }

  const m = f.match(/\b(\d)\s*(?:e|er|ere|eme)?\s*(?:annee)?\s*(primaire|college|lycee)?/)
  if (m) {
    const n = Number(m[1])
    const cycle = normalizeNiveau(m[2] || filiereHint || "") || filiereHint || null
    if (cycle === "Primaire" && n >= 1 && n <= 6) return ANNEE_PAR_NIVEAU.Primaire[n - 1] ?? null
    if (cycle === "Collège" && n >= 1 && n <= 3) return ANNEE_PAR_NIVEAU.Collège[n - 1] ?? null
  }

  return null
}

function defaultAnneeForNiveau(niveau: Niveau): string {
  return ANNEE_PAR_NIVEAU[niveau][0]!
}

export function parseClassSpec(message: string): ClassSpec {
  const spec: ClassSpec = {}
  const filiere = normalizeNiveau(message)
  if (filiere) spec.filiere = filiere

  const annee = resolveAnneeLabel(message, filiere)
  if (annee) {
    spec.annee = annee
    spec.filiere = getNiveauForAnnee(annee) ?? spec.filiere
  }

  const cap = message.match(/\b(\d{1,3})\s*(?:[ée]l[eè]ves?|places?|capacit[eé])/i)
  if (cap?.[1]) {
    const n = Number(cap[1])
    if (n >= 1 && n <= 200) spec.capacity = n
  }

  const quoted = message.match(/[«"']([^»"']{1,80})[»"']/)
  if (quoted?.[1]?.trim()) spec.name = quoted[1].trim()
  else {
    const named = message.match(/\b(?:nomm[ée]e?|appel[ée]e?|nom)\s*[:\s]+([^\n,]{1,80})/i)
    if (named?.[1]?.trim()) spec.name = named[1].trim()
  }

  return spec
}

/** Complète année si seul le niveau est donné — pour que la classe apparaisse dans les filtres admin. */
export function completeClassSpec(spec: ClassSpec): ClassSpec {
  const out = { ...spec }
  if (!out.annee && out.filiere) out.annee = defaultAnneeForNiveau(out.filiere)
  if (out.annee && !out.filiere) out.filiere = getNiveauForAnnee(out.annee) ?? out.filiere
  return out
}
