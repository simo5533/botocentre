import { Prisma } from '@prisma/client'
import { prisma } from '@/database/db'
import { getCurrentSchoolYear } from '@/lib/school-year'
import { centreTransaction } from './transaction'
import { centreDate, cents, invoiceBalance, monthBounds, reminderStage } from './rules'

export class CentreRuleError extends Error {}
export const defaultBillingSettings = { dueDay: 5, beforeDays: 3, repeatDays: 7, automatic: true }
export async function billingSettings() {
  const row = await prisma.appConfig.findUnique({ where: { key: 'centreBilling' } })
  try {
    return {
      ...defaultBillingSettings,
      ...JSON.parse(row?.value ?? '{}'),
    } as typeof defaultBillingSettings
  } catch {
    return defaultBillingSettings
  }
}

/** Creates only the requested month's charges, never rewrites an issued tariff. */
export async function generateInvoices(yearMonth: string) {
  const { start, end } = monthBounds(yearMonth)
  const schoolYear = await getCurrentSchoolYear(prisma)
  const [first, last] = schoolYear.split('-').map(Number)
  if (start < new Date(Date.UTC(first, 8, 1)) || start >= new Date(Date.UTC(last, 8, 1)))
    throw new CentreRuleError('Ce mois ne fait pas partie de la période scolaire courante.')
  if (yearMonth > centreDate().slice(0, 7))
    throw new CentreRuleError('Les échéances futures seront créées au début du mois concerné.')
  const settings = await billingSettings()
  const dueDate = new Date(
    Date.UTC(start.getUTCFullYear(), start.getUTCMonth(), Math.min(settings.dueDay, 28), 12)
  )
  const result = await centreTransaction(async tx => {
    const enrollments = await tx.studentSubjectEnrollment.findMany({
      where: { schoolYear, status: 'ACTIVE', startedAt: { lt: end } },
      include: { subject: { select: { name: true } } },
    })
    // Ambiguous historic cash entries must be reconciled before issuing a duplicate charge.
    const legacy = await tx.studentMonthlyPaymentEntry.findMany({
      where: {
        yearMonth,
        centreInvoiceId: null,
        centreAllocations: { none: {} },
        studentId: { in: enrollments.map(e => e.studentId) },
      },
      select: { studentId: true },
    })
    const blocked = new Set(legacy.map(e => e.studentId))
    let created = 0
    for (const e of enrollments) {
      const existing = await tx.centreInvoice.findUnique({
        where: { enrollmentId_yearMonth: { enrollmentId: e.id, yearMonth } },
      })
      if (existing) continue
      await tx.centreInvoice.create({
        data: {
          enrollmentId: e.id,
          studentId: e.studentId,
          yearMonth,
          subjectName: e.subject.name,
          amount: e.feeAmount,
          dueDate,
        },
      })
      created++
    }
    return { created, needsReconciliation: [...blocked] }
  })
  return result
}

export async function listInvoices(where: Prisma.CentreInvoiceWhereInput) {
  const rows = await prisma.centreInvoice.findMany({
    where,
    orderBy: [{ dueDate: 'asc' }, { id: 'asc' }],
    include: {
      student: { select: { id: true, firstName: true, lastName: true } },
      allocations: { include: { payment: true } },
      payments: {
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          amount: true,
          remise: true,
          receiptNumber: true,
          createdAt: true,
          paymentMethod: true,
        },
      },
    },
  })
  return rows.map(row => ({
    id: row.id,
    student: row.student,
    subjectName: row.subjectName,
    yearMonth: row.yearMonth,
    dueDate: row.dueDate.toISOString(),
    cancelledAt: row.cancelledAt,
    ...invoiceBalance(row.amount, [...row.payments, ...row.allocations]),
    payments: [
      ...row.payments.map(p => ({
        ...p,
        amount: p.amount.toString(),
        remise: p.remise?.toString() ?? null,
        createdAt: p.createdAt.toISOString(),
      })),
      ...row.allocations.map(a => ({
        id: a.paymentId,
        receiptNumber: a.payment.receiptNumber,
        amount: a.amount.toString(),
        remise: a.remise.toString(),
        createdAt: a.payment.createdAt.toISOString(),
        paymentMethod: a.payment.paymentMethod,
      })),
    ],
  }))
}

export async function recordInvoicePayment(input: {
  invoiceId: number
  amount: number
  remise?: number
  paymentMethod: string
  requestKey: string
  adminId: number
}) {
  return centreTransaction(async tx => {
    const repeated = await tx.studentMonthlyPaymentEntry.findUnique({
      where: { requestKey: input.requestKey },
    })
    if (repeated) {
      if (
        repeated.centreInvoiceId !== input.invoiceId ||
        cents(repeated.amount) !== cents(input.amount) ||
        cents(repeated.remise) !== cents(input.remise) ||
        repeated.paymentMethod !== input.paymentMethod
      )
        throw new CentreRuleError(
          'Cette référence de requête a déjà été utilisée pour une autre saisie.'
        )
      return { id: repeated.id, receiptNumber: repeated.receiptNumber }
    }
    const invoice = await tx.centreInvoice.findUnique({
      where: { id: input.invoiceId },
      include: { payments: true, allocations: true },
    })
    if (!invoice || invoice.cancelledAt)
      throw new CentreRuleError('Échéance introuvable ou annulée.')
    const balance = invoiceBalance(invoice.amount, [...invoice.payments, ...invoice.allocations])
    const unmatched = await tx.studentMonthlyPaymentEntry.count({
      where: {
        studentId: invoice.studentId,
        yearMonth: invoice.yearMonth,
        centreInvoiceId: null,
        centreAllocations: { none: {} },
      },
    })
    if (unmatched)
      throw new CentreRuleError(
        "Rapprochez d'abord les encaissements historiques de cet élève pour ce mois."
      )
    const received = cents(input.amount),
      discount = cents(input.remise)
    if (received + discount <= 0 || received + discount > cents(balance.remaining))
      throw new CentreRuleError(
        'Le paiement et la remise doivent être positifs et ne pas dépasser le reste à payer.'
      )
    const payment = await tx.studentMonthlyPaymentEntry.create({
      data: {
        studentId: invoice.studentId,
        subjectEnrollmentId: invoice.enrollmentId,
        centreInvoiceId: invoice.id,
        yearMonth: invoice.yearMonth,
        amount: new Prisma.Decimal(input.amount.toFixed(2)),
        remise: new Prisma.Decimal((input.remise ?? 0).toFixed(2)),
        paymentMethod: input.paymentMethod,
        requestKey: input.requestKey,
        adminId: input.adminId,
        description: `${invoice.subjectName} - ${invoice.yearMonth}`,
      },
    })
    const receiptNumber = `BC-${payment.createdAt.getUTCFullYear()}-${String(payment.id).padStart(8, '0')}`
    await tx.studentMonthlyPaymentEntry.update({
      where: { id: payment.id },
      data: { receiptNumber },
    })
    await tx.studentNotification.create({
      data: {
        studentId: invoice.studentId,
        type: 'paiement',
        title: 'Paiement enregistré',
        message: `${input.amount.toFixed(2)} DH reçus pour ${invoice.subjectName} (${invoice.yearMonth}). Reçu ${receiptNumber}.`,
        linkUrl: '/dashboard/inscriptions',
        entityType: 'CentrePayment',
        entityId: payment.id,
      },
    })
    return { id: payment.id, receiptNumber }
  })
}

/** Both the delivery marker and portal notifications commit together, including concurrent cron calls. */
export async function sendPaymentReminders(now = new Date()) {
  const settings = await billingSettings(),
    today = centreDate(now)
  const rows = await prisma.centreInvoice.findMany({
    where: { cancelledAt: null },
    select: { id: true },
  })
  let sent = 0
  for (const row of rows) {
    const delivered = await centreTransaction(async tx => {
      const invoice = await tx.centreInvoice.findUnique({
        where: { id: row.id },
        include: {
          payments: true,
          allocations: true,
          student: { select: { parentId: true, firstName: true, lastName: true } },
        },
      })
      if (!invoice || invoice.cancelledAt) return false
      const balance = invoiceBalance(invoice.amount, [...invoice.payments, ...invoice.allocations])
      if (!balance.remaining) return false
      const unmatched = await tx.studentMonthlyPaymentEntry.count({
        where: {
          studentId: invoice.studentId,
          yearMonth: invoice.yearMonth,
          centreInvoiceId: null,
          centreAllocations: { none: {} },
        },
      })
      if (unmatched) return false
      const stage = reminderStage(invoice.dueDate, today, settings.beforeDays, settings.repeatDays)
      if (!stage) return false
      const exists = await tx.centrePaymentReminder.findUnique({
        where: { invoiceId_stage: { invoiceId: invoice.id, stage } },
      })
      if (exists) return false
      await tx.centrePaymentReminder.create({ data: { invoiceId: invoice.id, stage } })
      const title = stage.startsWith('OVERDUE') ? 'Paiement en retard' : 'Échéance de paiement'
      const message = `${invoice.subjectName} (${invoice.yearMonth}) : ${balance.remaining.toFixed(2)} DH à régler. Échéance : ${invoice.dueDate.toISOString().slice(0, 10)}.`
      await tx.studentNotification.create({
        data: {
          studentId: invoice.studentId,
          type: 'paiement',
          title,
          message,
          linkUrl: '/dashboard/inscriptions',
          entityType: 'CentreInvoice',
          entityId: invoice.id,
        },
      })
      if (invoice.student.parentId)
        await tx.parentNotification.create({
          data: {
            parentId: invoice.student.parentId,
            type: 'paiement',
            title,
            message: `${invoice.student.firstName} ${invoice.student.lastName} : ${message}`,
          },
        })
      return true
    })
    if (delivered) sent++
  }
  return { sent }
}

/** Allocate an original cash entry across that pupil's monthly invoices, without duplicate cash. */
export async function reconcileHistoricPayment(paymentId: number) {
  return centreTransaction(async tx => {
    const payment = await tx.studentMonthlyPaymentEntry.findUnique({
      where: { id: paymentId },
      include: { centreAllocations: true },
    })
    if (!payment || payment.centreInvoiceId)
      throw new CentreRuleError('Encaissement historique introuvable.')
    if (payment.centreAllocations.length)
      return { allocated: false, receiptNumber: payment.receiptNumber }
    const invoices = await tx.centreInvoice.findMany({
      where: { studentId: payment.studentId, yearMonth: payment.yearMonth, cancelledAt: null },
      include: { payments: true, allocations: true },
      orderBy: { id: 'asc' },
    })
    let cash = cents(payment.amount),
      discount = cents(payment.remise)
    if (cash + discount <= 0)
      throw new CentreRuleError('Cette ligne ne contient aucun montant à rapprocher.')
    for (const invoice of invoices) {
      let remaining = cents(
        invoiceBalance(invoice.amount, [...invoice.payments, ...invoice.allocations]).remaining
      )
      const allocatedCash = Math.min(cash, remaining)
      cash -= allocatedCash
      remaining -= allocatedCash
      const allocatedDiscount = Math.min(discount, remaining)
      discount -= allocatedDiscount
      if (allocatedCash + allocatedDiscount)
        await tx.centrePaymentAllocation.create({
          data: {
            paymentId,
            invoiceId: invoice.id,
            amount: new Prisma.Decimal(allocatedCash).div(100),
            remise: new Prisma.Decimal(allocatedDiscount).div(100),
          },
        })
    }
    if (cash + discount)
      throw new CentreRuleError(
        'Le montant historique dépasse les échéances disponibles. Vérifiez les inscriptions, tarifs et mois avant le rapprochement.'
      )
    const receiptNumber = `BC-${payment.createdAt.getUTCFullYear()}-${String(payment.id).padStart(8, '0')}`
    await tx.studentMonthlyPaymentEntry.update({
      where: { id: payment.id },
      data: { receiptNumber },
    })
    return { allocated: true, receiptNumber }
  })
}
