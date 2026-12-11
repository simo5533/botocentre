import { Prisma } from "@prisma/client"
import { prisma } from "@/database/db"
import { getNiveauForAnnee, ANNEE_PAR_NIVEAU, type Niveau } from "@/lib/school-levels"
import { normalizeProfessorModulesDetail } from "@/lib/professor-modules"
import { getCurrentSchoolYear } from "@/lib/school-year"
import { matchesEnrollmentSlot, occupiedSeatsByClass } from "@/lib/subjects/groups"
import { centreTransaction } from "@/lib/centre/transaction"

const primaire = ANNEE_PAR_NIVEAU.Primaire
const college = ANNEE_PAR_NIVEAU.Collège
const lycee = ANNEE_PAR_NIVEAU.Lycée
const allYears = [...primaire, ...college, ...lycee]

function yearsFrom(list: readonly string[], start: number): string[] {
  return list.slice(start)
}

function lyceeMatching(predicate: (year: string) => boolean): string[] {
  return lycee.filter(predicate)
}

/**
 * Jeu initial, inséré une seule fois si le catalogue est vide.
 * Les règles d'inscription lisent la base, pas cette liste.
 */
const DEFAULT_SUBJECTS: { name: string; annees: string[] }[] = [
  { name: "Mathématiques", annees: allYears },
  { name: "Français", annees: allYears },
  { name: "Arabe", annees: allYears },
  { name: "Éducation islamique", annees: allYears },
  {
    name: "Anglais",
    annees: [...yearsFrom(primaire, 3), ...college, ...lycee],
  },
  {
    name: "Histoire-Géographie",
    annees: [...yearsFrom(primaire, 3), ...college, ...lycee],
  },
  {
    name: "Éducation civique",
    annees: [...yearsFrom(primaire, 3), ...college, ...lycee],
  },
  {
    name: "Informatique",
    annees: [...yearsFrom(primaire, 4), ...college, ...lycee],
  },
  {
    name: "Physique-Chimie",
    annees: [
      ...college,
      ...lyceeMatching(
        (year) =>
          !year.includes("Lettres") && !year.includes("Sciences Humaines") && !year.includes("Professionnel"),
      ),
    ],
  },
  {
    name: "Sciences de la Vie et de la Terre (SVT)",
    annees: [
      ...college,
      ...lyceeMatching(
        (year) =>
          !year.includes("Lettres") &&
          !year.includes("Sciences Humaines") &&
          !year.includes("Professionnel") &&
          !year.includes("Électriques") &&
          !year.includes("Mécaniques"),
      ),
    ],
  },
  {
    name: "Philosophie",
    annees: lyceeMatching((year) => year === "2ème Bac Lettres" || year === "2ème Bac Sciences Humaines"),
  },
  {
    name: "Économie générale et statistiques",
    annees: lyceeMatching(
      (year) =>
        year.includes("Technologique") ||
        year.includes("Professionnel") ||
        year.includes("Sciences Humaines") ||
        year.includes("Bac Lettres"),
    ),
  },
  {
    name: "Comptabilité et organisation",
    annees: lyceeMatching(
      (year) =>
        year.includes("Technologique") ||
        year.includes("Professionnel") ||
        year.includes("Sciences Humaines") ||
        year.includes("Bac Lettres"),
    ),
  },
]

export async function ensureDefaultSubjectCatalog(): Promise<void> {
  const count = await prisma.schoolSubject.count()
  if (count > 0) return
  try {
    await prisma.$transaction(async (tx) => {
      const again = await tx.schoolSubject.count()
      if (again > 0) return
      for (const item of DEFAULT_SUBJECTS) {
        await tx.schoolSubject.create({
          data: {
            name: item.name,
            offers: {
              create: item.annees.map((annee) => ({ annee, filiere: "" })),
            },
          },
        })
      }
    })
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") return
    throw error
  }
}

export type CatalogSubject = {
  id: number
  name: string
  active: boolean
  archivedAt: string | null
  offers: { annee: string; filiere: string }[]
  tariffs: { annee: string; filiere: string; schoolYear: string; amount: string }[]
  teacherIds: number[]
  enrollmentCount: number
}

export type SubjectCatalog = {
  schoolYear: string
  subjects: CatalogSubject[]
  bundles: {
    id: number
    name: string
    schoolYear: string
    discountPercent: number
    active: boolean
    subjectIds: number[]
  }[]
  classes: {
    id: number
    name: string
    annee: string | null
    filiere: string | null
    capacity: number
    subjectId: number | null
    offeredSubjectIds: number[]
    occupied: number
  }[]
  professors: { id: number; firstName: string; lastName: string }[]
}

export async function listSubjectCatalog(): Promise<SubjectCatalog> {
  await ensureDefaultSubjectCatalog()
  const schoolYear = await getCurrentSchoolYear(prisma)
  const [subjects, bundles, classes, professors, counts] = await Promise.all([
    prisma.schoolSubject.findMany({
      orderBy: { name: "asc" },
      include: {
        offers: { orderBy: { annee: "asc" } },
        tariffs: { orderBy: [{ schoolYear: "asc" }, { annee: "asc" }] },
        teachers: { select: { professorId: true } },
      },
    }),
    prisma.subjectBundle.findMany({
      orderBy: { name: "asc" },
      include: { items: { select: { subjectId: true } } },
    }),
    prisma.classe.findMany({
      orderBy: { name: "asc" },
      where: { OR: [{ schoolYear }, { schoolYear: null }] },
      select: { id: true, name: true, annee: true, filiere: true, capacity: true, subjectId: true, scheduleSlots: { select: { subject: true } } },
    }),
    prisma.admin.findMany({
      where: { role: "PROFESSEUR", isActive: true },
      orderBy: [{ lastName: "asc" }, { firstName: "asc" }],
      select: { id: true, firstName: true, lastName: true },
    }),
    prisma.studentSubjectEnrollment.groupBy({
      by: ["subjectId"],
      where: { schoolYear, status: "ACTIVE" },
      _count: { id: true },
    }),
  ])
  const occupied = await occupiedSeatsByClass(classes.map((classe) => classe.id))
  const countBySubject = new Map(counts.map((row) => [row.subjectId, row._count.id]))

  return {
    schoolYear,
    subjects: subjects.map((subject) => ({
      id: subject.id,
      name: subject.name,
      active: subject.active,
      archivedAt: subject.archivedAt ? subject.archivedAt.toISOString() : null,
      offers: subject.offers.map((offer) => ({ annee: offer.annee, filiere: offer.filiere })),
      tariffs: subject.tariffs.map((tariff) => ({
        annee: tariff.annee,
        filiere: tariff.filiere,
        schoolYear: tariff.schoolYear,
        amount: tariff.amount.toString(),
      })),
      teacherIds: subject.teachers.map((teacher) => teacher.professorId),
      enrollmentCount: countBySubject.get(subject.id) ?? 0,
    })),
    bundles: bundles.map((bundle) => ({
      id: bundle.id,
      name: bundle.name,
      schoolYear: bundle.schoolYear,
      discountPercent: bundle.discountPercent,
      active: bundle.active,
      subjectIds: bundle.items.map((item) => item.subjectId),
    })),
    classes: classes.map(({ scheduleSlots, ...classe }) => ({
      ...classe,
      offeredSubjectIds: classe.subjectId != null ? [classe.subjectId] : subjects.filter(subject => scheduleSlots.some(slot => matchesEnrollmentSlot({ subjectId: subject.id, subject }, null, slot.subject))).map(subject => subject.id),
      occupied: occupied.get(classe.id) ?? 0,
    })),
    professors,
  }
}

export async function createSubject(name: string): Promise<{ id: number; name: string }> {
  const trimmed = name.trim()
  if (!trimmed) throw new CatalogError("Le nom de la matière est requis.")
  try {
    const subject = await prisma.schoolSubject.create({ data: { name: trimmed } })
    return { id: subject.id, name: subject.name }
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      throw new CatalogError("Cette matière existe déjà.")
    }
    throw error
  }
}

export async function updateSubject(
  id: number,
  patch: { name?: string; active?: boolean; archived?: boolean },
): Promise<void> {
  const data: Prisma.SchoolSubjectUpdateInput = {}
  if (patch.name !== undefined) {
    const trimmed = patch.name.trim()
    if (!trimmed) throw new CatalogError("Le nom de la matière est requis.")
    data.name = trimmed
  }
  if (patch.archived === true) {
    data.archivedAt = new Date()
    data.active = false
  } else if (patch.archived === false) {
    data.archivedAt = null
  }
  if (patch.active !== undefined && patch.archived !== true) data.active = patch.active
  try {
    await centreTransaction(async tx => {
      const existing = await tx.schoolSubject.findUnique({ where: { id }, select: { name: true } })
      if (!existing) throw new CatalogError("Matière introuvable.")
      await tx.schoolSubject.update({ where: { id }, data })
      if (typeof data.name !== "string" || data.name === existing.name) return

      // Les créneaux hérités stockent le nom de la matière en texte libre.
      const classes = {
        OR: [
          { subjectId: id },
          { subjectId: null, subjectEnrollments: { some: { subjectId: id } } },
        ],
      }
      const labels = await tx.classScheduleSlot.findMany({
        where: { classe: classes },
        select: { subject: true },
        distinct: ["subject"],
      })
      const oldLabels = labels.filter(({ subject }) =>
        matchesEnrollmentSlot({ subjectId: id, subject: existing }, null, subject),
      )
      if (oldLabels.length) {
        await tx.classScheduleSlot.updateMany({
          where: { classe: classes, subject: { in: oldLabels.map(row => row.subject) } },
          data: { subject: data.name },
        })
      }
    })
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      throw new CatalogError("Cette matière existe déjà.")
    }
    throw error
  }
}

export async function replaceSubjectOffers(
  subjectId: number,
  offers: { annee: string; filiere?: string }[],
): Promise<void> {
  await assertSubject(subjectId)
  const seen = new Set<string>()
  const rows: { subjectId: number; annee: string; filiere: string }[] = []
  for (const offer of offers) {
    const annee = offer.annee.trim()
    if (!annee) continue
    const filiere = (offer.filiere ?? "").trim()
    const key = `${annee}\n${filiere}`
    if (seen.has(key)) continue
    seen.add(key)
    rows.push({ subjectId, annee, filiere })
  }
  await prisma.$transaction([
    prisma.schoolSubjectOffer.deleteMany({ where: { subjectId } }),
    ...(rows.length > 0 ? [prisma.schoolSubjectOffer.createMany({ data: rows })] : []),
  ])
}

export async function replaceSubjectTariffs(
  subjectId: number,
  tariffs: { annee: string; filiere?: string; schoolYear: string; amount: number }[],
): Promise<void> {
  await assertSubject(subjectId)
  const seen = new Set<string>()
  const rows: { subjectId: number; annee: string; filiere: string; schoolYear: string; amount: Prisma.Decimal }[] = []
  for (const tariff of tariffs) {
    const annee = tariff.annee.trim()
    const schoolYear = tariff.schoolYear.trim()
    const filiere = (tariff.filiere ?? "").trim()
    if (!annee || !schoolYear) continue
    if (!Number.isFinite(tariff.amount) || tariff.amount < 0) {
      throw new CatalogError("Le tarif doit être un montant positif ou nul.")
    }
    const key = `${annee}\n${filiere}\n${schoolYear}`
    if (seen.has(key)) continue
    seen.add(key)
    rows.push({
      subjectId,
      annee,
      filiere,
      schoolYear,
      amount: new Prisma.Decimal(tariff.amount.toFixed(2)),
    })
  }
  await prisma.$transaction([
    prisma.schoolSubjectTariff.deleteMany({ where: { subjectId } }),
    ...(rows.length > 0 ? [prisma.schoolSubjectTariff.createMany({ data: rows })] : []),
  ])
}

export async function replaceSubjectTeachers(subjectId: number, professorIds: number[]): Promise<void> {
  const subject = await prisma.schoolSubject.findUnique({
    where: { id: subjectId },
    include: { offers: true },
  })
  if (!subject) throw new CatalogError("Matière introuvable.")
  const uniqueIds = [...new Set(professorIds)]
  if (uniqueIds.length > 0) {
    const professors = await prisma.admin.findMany({
      where: { id: { in: uniqueIds }, role: "PROFESSEUR" },
      select: { id: true },
    })
    if (professors.length !== uniqueIds.length) {
      throw new CatalogError("Un des professeurs sélectionnés est introuvable.")
    }
  }
  const used = await prisma.classScheduleSlot.findFirst({ where: { classe: { subjectId }, professorId: { not: null, notIn: uniqueIds } } })
  if (used) throw new CatalogError("Ce professeur assure des séances de cette matière. Réaffectez les séances avant de le retirer.")
  await prisma.$transaction([
    prisma.schoolSubjectTeacher.deleteMany({ where: { subjectId } }),
    ...(uniqueIds.length > 0
      ? [
          prisma.schoolSubjectTeacher.createMany({
            data: uniqueIds.map((professorId) => ({ subjectId, professorId })),
          }),
        ]
      : []),
  ])
  const niveaux = niveauxFromOffers(subject.offers)
  if (niveaux.length === 0 || uniqueIds.length === 0) return
  const professors = await prisma.admin.findMany({
    where: { id: { in: uniqueIds } },
    select: { id: true, modules: true, modulesDetail: true, department: true },
  })
  for (const professor of professors) {
    const detail = normalizeProfessorModulesDetail(professor.modulesDetail, professor.modules, professor.department)
    const existing = detail.find((item) => item.moduleName.trim().toLowerCase() === subject.name.trim().toLowerCase())
    if (existing) {
      for (const niveau of niveaux) {
        if (!existing.niveaux.includes(niveau)) existing.niveaux.push(niveau)
      }
    } else {
      detail.push({ moduleName: subject.name, niveaux })
    }
    await prisma.admin.update({
      where: { id: professor.id },
      data: {
        modulesDetail: detail as unknown as Prisma.InputJsonValue,
        modules: detail.map((item) => item.moduleName).join(", "),
      },
    })
  }
}

function niveauxFromOffers(offers: { annee: string }[]): Niveau[] {
  const niveaux: Niveau[] = []
  for (const offer of offers) {
    const niveau = getNiveauForAnnee(offer.annee)
    if (niveau && !niveaux.includes(niveau)) niveaux.push(niveau)
  }
  return niveaux
}

export async function createSubjectBundle(input: {
  name: string
  schoolYear: string
  discountPercent: number
  subjectIds: number[]
}): Promise<{ id: number }> {
  const name = input.name.trim()
  if (!name) throw new CatalogError("Le nom de l'offre est requis.")
  if (!Number.isInteger(input.discountPercent) || input.discountPercent < 0 || input.discountPercent > 100) {
    throw new CatalogError("La réduction doit être un pourcentage entre 0 et 100.")
  }
  const subjectIds = [...new Set(input.subjectIds)]
  if (subjectIds.length === 0) throw new CatalogError("Choisissez au moins une matière.")
  const found = await prisma.schoolSubject.count({ where: { id: { in: subjectIds } } })
  if (found !== subjectIds.length) throw new CatalogError("Une des matières de l'offre est introuvable.")
  const bundle = await prisma.subjectBundle.create({
    data: {
      name,
      schoolYear: input.schoolYear.trim(),
      discountPercent: input.discountPercent,
      items: { create: subjectIds.map((subjectId) => ({ subjectId })) },
    },
  })
  return { id: bundle.id }
}

export async function updateSubjectBundle(
  id: number,
  patch: { active?: boolean; discountPercent?: number; name?: string; subjectIds?: number[] },
): Promise<void> {
  const existing = await prisma.subjectBundle.findUnique({ where: { id } })
  if (!existing) throw new CatalogError("Offre introuvable.")
  if (
    patch.discountPercent !== undefined &&
    (!Number.isInteger(patch.discountPercent) || patch.discountPercent < 0 || patch.discountPercent > 100)
  ) {
    throw new CatalogError("La réduction doit être un pourcentage entre 0 et 100.")
  }
  await prisma.subjectBundle.update({
    where: { id },
    data: {
      ...(patch.name !== undefined ? { name: patch.name.trim() } : {}),
      ...(patch.active !== undefined ? { active: patch.active } : {}),
      ...(patch.discountPercent !== undefined ? { discountPercent: patch.discountPercent } : {}),
    },
  })
  if (patch.subjectIds) {
    const subjectIds = [...new Set(patch.subjectIds)]
    const found = await prisma.schoolSubject.count({ where: { id: { in: subjectIds } } })
    if (found !== subjectIds.length) throw new CatalogError("Une des matières de l'offre est introuvable.")
    await prisma.$transaction([
      prisma.subjectBundleItem.deleteMany({ where: { bundleId: id } }),
      ...(subjectIds.length > 0
        ? [prisma.subjectBundleItem.createMany({ data: subjectIds.map((subjectId) => ({ bundleId: id, subjectId })) })]
        : []),
    ])
  }
}

async function assertSubject(subjectId: number): Promise<void> {
  const subject = await prisma.schoolSubject.findUnique({ where: { id: subjectId }, select: { id: true } })
  if (!subject) throw new CatalogError("Matière introuvable.")
}

export class CatalogError extends Error {
  constructor(message: string) {
    super(message)
    this.name = "CatalogError"
  }
}
