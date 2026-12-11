import { prisma } from '@/database/db'
import { getCurrentSchoolYear } from '@/lib/school-year'
import { getNiveauForAnnee, TOUTES_ANNEES } from '@/lib/school-levels'
import { CentreRuleError } from './billing'
import { centreTransaction } from './transaction'

export async function createCentreGroup(input: { subjectId: number; annee: string; capacity?: number; name?: string; weeklySessions?: number; sessionMinutes?: number }) {
  if (!input.subjectId || !TOUTES_ANNEES.includes(input.annee)) throw new CentreRuleError('Choisissez une matière et une année pédagogique précise.')
  const schoolYear = await getCurrentSchoolYear(prisma)
  return centreTransaction(async tx => {
    const subject = await tx.schoolSubject.findUnique({ where: { id: input.subjectId } })
    if (!subject?.active || subject.archivedAt) throw new CentreRuleError('Matière indisponible.')
    const offer = await tx.schoolSubjectOffer.findFirst({ where: { subjectId: input.subjectId, annee: input.annee } })
    if (!offer) throw new CentreRuleError('Cette matière n’est pas proposée pour cette année. Configurez son offre dans le catalogue.')
    const count = await tx.classe.count({ where: { subjectId: input.subjectId, annee: input.annee, schoolYear } })
    return tx.classe.create({ data: {
      subjectId: input.subjectId, schoolYear, annee: input.annee, filiere: getNiveauForAnnee(input.annee),
      name: input.name?.trim() || `${subject.name} · ${input.annee} · ${schoolYear} · G${count + 1}`,
      capacity: Math.max(1, Math.min(200, input.capacity ?? 30)), weeklySessions: Math.max(1, Math.min(7, input.weeklySessions ?? 2)), sessionMinutes: Math.max(30, Math.min(240, input.sessionMinutes ?? 60)),
    } })
  })
}
