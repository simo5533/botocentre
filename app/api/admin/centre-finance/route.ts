import { NextRequest } from 'next/server'
import { z } from 'zod'
import { requireAdmin } from '@/lib/admin-auth'
import { prisma } from '@/database/db'
import { successResponse, errorResponse } from '@/lib/api-response'
import {
  reconcileHistoricPayment,
  billingSettings,
  generateInvoices,
  listInvoices,
  recordInvoicePayment,
  sendPaymentReminders,
  CentreRuleError,
} from '@/lib/centre/billing'
import { logger } from '@/lib/logger'

const settingsSchema = z.object({
  dueDay: z.number().int().min(1).max(28),
  beforeDays: z.number().int().min(0).max(14),
  repeatDays: z.number().int().min(1).max(31),
  automatic: z.boolean(),
})
const actions = z.discriminatedUnion('action', [
  z.object({
    action: z.literal('generate'),
    yearMonth: z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/),
  }),
  z.object({ action: z.literal('remind') }),
  z.object({ action: z.literal('reconcile'), paymentId: z.number().int().positive() }),
  z.object({ action: z.literal('settings'), settings: settingsSchema }),
  z.object({
    action: z.literal('pay'),
    invoiceId: z.number().int().positive(),
    amount: z.number().min(0).max(999999.99).multipleOf(0.01),
    remise: z.number().min(0).max(999999.99).multipleOf(0.01).optional(),
    paymentMethod: z.enum(['CASH', 'CHEQUE', 'TRANSFER', 'OTHER']),
    requestKey: z.string().uuid(),
  }),
])
async function financeAdmin() {
  const admin = await requireAdmin()
  if (!['ADMIN', 'SUPER_ADMIN', 'SCOLARITE'].includes(admin.role))
    throw new CentreRuleError("Accès trésorerie réservé à l'administration.")
  return admin
}
export async function GET(req: NextRequest) {
  try {
    await financeAdmin()
    const month = req.nextUrl.searchParams.get('yearMonth')
    if (!month || !/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) return errorResponse('Mois invalide', 400)
    const [invoices, settings, legacy] = await Promise.all([
      listInvoices({ yearMonth: month }),
      billingSettings(),
      prisma.studentMonthlyPaymentEntry.findMany({
        where: { yearMonth: month, centreInvoiceId: null, centreAllocations: { none: {} } },
        select: {
          id: true,
          studentId: true,
          amount: true,
          remise: true,
          student: { select: { firstName: true, lastName: true } },
        },
      }),
    ])
    return successResponse({
      invoices,
      settings,
      needsReconciliation: legacy.map(p => ({
        ...p,
        amount: p.amount.toString(),
        remise: p.remise?.toString() ?? '0',
      })),
    })
  } catch (error) {
    logger.error('[centre-finance] GET', { error })
    return errorResponse(
      error instanceof CentreRuleError
        ? error.message
        : 'Chargement impossible. Vérifiez les migrations de la base.',
      error instanceof CentreRuleError ? 403 : 500
    )
  }
}
export async function POST(req: NextRequest) {
  try {
    const admin = await financeAdmin()
    const parsed = actions.safeParse(await req.json())
    if (!parsed.success)
      return errorResponse(parsed.error.issues[0]?.message ?? 'Données invalides', 400)
    const action = parsed.data
    if (action.action === 'generate')
      return successResponse(await generateInvoices(action.yearMonth))
    if (action.action === 'reconcile')
      return successResponse(await reconcileHistoricPayment(action.paymentId))
    if (action.action === 'remind') return successResponse(await sendPaymentReminders())
    if (action.action === 'settings') {
      await prisma.appConfig.upsert({
        where: { key: 'centreBilling' },
        create: { key: 'centreBilling', value: JSON.stringify(action.settings) },
        update: { value: JSON.stringify(action.settings) },
      })
      return successResponse(action.settings)
    }
    return successResponse(
      await recordInvoicePayment({
        invoiceId: action.invoiceId!,
        amount: action.amount!,
        remise: action.remise,
        paymentMethod: action.paymentMethod!,
        requestKey: action.requestKey!,
        adminId: admin.adminId,
      }),
      201
    )
  } catch (error) {
    logger.error('[centre-finance] POST', { error })
    return errorResponse(
      error instanceof CentreRuleError
        ? error.message
        : 'Opération impossible. Réessayez avec la même référence de paiement.',
      error instanceof CentreRuleError ? 400 : 500
    )
  }
}
