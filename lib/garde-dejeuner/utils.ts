const YEAR_MONTH = /^\d{4}-(0[1-9]|1[0-2])$/

export function isValidYearMonth(value: string): boolean {
  return YEAR_MONTH.test(value)
}

export function defaultYearMonth(): string {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`
}

/** Dernier jour du mois (YYYY-MM) en UTC date-only. */
export function lastDayOfYearMonth(yearMonth: string): Date {
  const [y, m] = yearMonth.split("-").map(Number)
  return new Date(Date.UTC(y, m, 0))
}

/** Premier jour du mois (YYYY-MM) en UTC date-only. */
export function firstDayOfYearMonth(yearMonth: string): Date {
  const [y, m] = yearMonth.split("-").map(Number)
  return new Date(Date.UTC(y, m - 1, 1))
}

export function enrollmentAppliesToMonth(startDate: Date, yearMonth: string, active: boolean): boolean {
  if (!active) return false
  const monthEnd = lastDayOfYearMonth(yearMonth)
  const start = new Date(startDate)
  start.setUTCHours(0, 0, 0, 0)
  return start <= monthEnd
}

export function formatDh(amount: number): string {
  if (!Number.isFinite(amount) || amount <= 0) return "0 DH"
  return `${amount.toLocaleString("fr-FR", { minimumFractionDigits: 0, maximumFractionDigits: 2 })} DH`
}

export function parseDecimal(value: unknown): number {
  if (value == null) return 0
  const n = typeof value === "number" ? value : parseFloat(String(value).replace(",", "."))
  return Number.isFinite(n) ? n : 0
}
