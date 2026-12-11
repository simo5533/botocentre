import { prisma } from "@/database/db"
import { completeClassSpec, foldFr, parseClassSpec, type ClassSpec } from "@/lib/agent/parse-class-spec"

export type ResolvedClass = { id: number; name: string; annee: string | null; filiere: string | null }

const CLASS_SELECT = { id: true, name: true, annee: true, filiere: true } as const

/** Extrait un id classe explicite (#25, classe #25, id 25…). */
export function extractExplicitClassIdFromQuery(queryHint: string): number | undefined {
  const text = queryHint.trim()
  if (!text) return undefined

  const classeMatch = text.match(/\b(?:classe|groupe)\s*#?\s*(\d+)/i)
  if (classeMatch?.[1]) return Number(classeMatch[1])

  const hashMatches = [...text.matchAll(/#(\d+)/g)]
  if (hashMatches.length === 1) return Number(hashMatches[0]![1])
  if (hashMatches.length > 1) {
    const afterClasse = text.match(/\b(?:classe|groupe)\s*#(\d+)/i)
    if (afterClasse?.[1]) return Number(afterClasse[1])
    return Number(hashMatches[hashMatches.length - 1]![1])
  }

  const nMatch = text.match(/\bn[°o]?\s*(\d+)\b/i)
  if (nMatch?.[1]) return Number(nMatch[1])

  const idMatch = text.match(/\bid\s*:?\s*(\d+)/i)
  if (idMatch?.[1]) return Number(idMatch[1])

  const loneId = text.match(/^\s*(?:(?:classe|groupe)\s*)?(\d{1,6})\s*$/i)
  if (loneId?.[1]) return Number(loneId[1])

  return undefined
}

/** Réduit une liste de classes quand le libellé ou le nom cible une seule classe. */
export function pickUniqueClassFromCandidates(
  queryHint: string,
  rows: ResolvedClass[],
): ResolvedClass[] {
  if (rows.length <= 1) return rows

  const idFromHint = extractExplicitClassIdFromQuery(queryHint)
  if (idFromHint) {
    const byId = rows.find((c) => c.id === idFromHint)
    if (byId) return [byId]
  }

  const folded = foldFr(queryHint)

  const byFullName = [...rows].sort((a, b) => foldFr(b.name).length - foldFr(a.name).length)
  for (const c of byFullName) {
    const fn = foldFr(c.name)
    if (fn.length >= 4 && folded.includes(fn)) return [c]
  }

  for (const c of rows) {
    const nameParts = foldFr(c.name).split(" ").filter((w) => w.length >= 2)
    const uniquelyIdentifies = nameParts.some((part) => {
      if (!folded.includes(part)) return false
      return rows.filter((r) => foldFr(r.name).includes(part)).length === 1
    })
    if (uniquelyIdentifies) return [c]
  }

  return rows
}

function hasClassFilter(spec: ClassSpec, queryHint: string): boolean {
  if (spec.annee || spec.filiere || spec.name) return true
  return /\b(?:classe|groupe)\s*#?\s*\d+/i.test(queryHint) || extractExplicitClassIdFromQuery(queryHint) != null
}

/** Toutes les classes (bulletin / EDT pour chaque classe). */
export async function listAllClasses(): Promise<ResolvedClass[]> {
  return prisma.classe.findMany({
    orderBy: [{ annee: "asc" }, { name: "asc" }],
    select: CLASS_SELECT,
  })
}

/** Classes ciblées par la phrase, ou toutes si aucun filtre classe. */
export async function resolveClassesFromQuery(
  queryHint?: string | null,
  explicitClassId?: number | null,
): Promise<ResolvedClass[]> {
  const classIdFromHint = queryHint ? extractExplicitClassIdFromQuery(queryHint) : undefined
  const classId = explicitClassId ?? classIdFromHint

  if (classId) {
    const c = await prisma.classe.findUnique({
      where: { id: classId },
      select: CLASS_SELECT,
    })
    return c ? [c] : []
  }

  if (!queryHint?.trim()) {
    return listAllClasses()
  }

  const spec = completeClassSpec(parseClassSpec(queryHint))
  const where: Record<string, unknown> = {}
  if (spec.filiere) where.filiere = spec.filiere
  if (spec.annee) where.annee = spec.annee
  if (spec.name) where.name = { contains: spec.name }

  let rows: ResolvedClass[] = []

  if (Object.keys(where).length > 0) {
    rows = await prisma.classe.findMany({
      where,
      orderBy: [{ annee: "asc" }, { name: "asc" }],
      select: CLASS_SELECT,
    })
  }

  if (rows.length === 0 && hasClassFilter(spec, queryHint)) {
    const folded = foldFr(queryHint)
    const all = await listAllClasses()
    rows = all.filter((c) => {
      const fn = foldFr(c.name)
      const fa = c.annee ? foldFr(c.annee) : ""
      const ff = c.filiere ? foldFr(c.filiere) : ""
      return (
        folded.includes(fn) ||
        (fa.length > 0 && folded.includes(fa)) ||
        (ff.length > 0 && folded.includes(ff)) ||
        fn.split(" ").every((w) => w.length > 2 && folded.includes(w))
      )
    })
  }

  if (rows.length === 0 && !hasClassFilter(spec, queryHint)) {
    rows = await listAllClasses()
  }

  return pickUniqueClassFromCandidates(queryHint, rows)
}

/** Classes pour liens PDF — toutes si pas de filtre, sinon celles demandées. */
export async function classesForDownloadLinks(
  queryHint?: string | null,
  explicitClassId?: number | null,
): Promise<ResolvedClass[]> {
  const resolved = await resolveClassesFromQuery(queryHint, explicitClassId)
  if (resolved.length > 0) return resolved
  return listAllClasses()
}
