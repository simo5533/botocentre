/** Pure business rules shared by billing and scheduling. Money is calculated in centimes. */
export function monthBounds(yearMonth: string) {
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(yearMonth)) throw new Error('Mois invalide')
  const [year, month] = yearMonth.split('-').map(Number)
  return { start: new Date(Date.UTC(year, month - 1, 1)), end: new Date(Date.UTC(year, month, 1)) }
}

export function centreDate(now = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Africa/Casablanca',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(now)
}

export function cents(value: unknown): number {
  const n = Number(value ?? 0)
  if (!Number.isFinite(n) || n < 0) throw new Error('Montant invalide')
  return Math.round(n * 100)
}

export function invoiceBalance(amount: unknown, payments: { amount: unknown; remise?: unknown }[]) {
  const total = cents(amount)
  const paid = payments.reduce((s, p) => s + cents(p.amount), 0)
  const discount = payments.reduce((s, p) => s + cents(p.remise), 0)
  return {
    amount: total / 100,
    paid: paid / 100,
    discount: discount / 100,
    remaining: Math.max(0, total - paid - discount) / 100,
  }
}

export function overlaps(
  a: { dayOfWeek: number; startTime: string; endTime: string },
  b: { dayOfWeek: number; startTime: string; endTime: string }
) {
  return a.dayOfWeek === b.dayOfWeek && a.startTime < b.endTime && a.endTime > b.startTime
}

export function validTimes(start: string, end: string) {
  const time = /^([01]\d|2[0-3]):[0-5]\d$/
  return time.test(start) && time.test(end) && start < end
}

export function reminderStage(
  dueDate: Date,
  today: string,
  beforeDays: number,
  repeatDays: number
): string | null {
  const days = Math.round(
    (Date.parse(today + 'T00:00:00Z') -
      Date.parse(dueDate.toISOString().slice(0, 10) + 'T00:00:00Z')) /
      86400000
  )
  if (days < -beforeDays) return null
  if (days < 0) return 'BEFORE'
  if (days === 0) return 'DUE'
  return `OVERDUE-${Math.floor((days - 1) / repeatDays)}`
}
