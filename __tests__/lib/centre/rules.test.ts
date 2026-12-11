import {
  centreDate,
  invoiceBalance,
  monthBounds,
  overlaps,
  reminderStage,
  validTimes,
} from '@/lib/centre/rules'

describe('centre scheduling and billing rules', () => {
  it('accumulates instalments and discounts using centimes', () => {
    expect(
      invoiceBalance('300.00', [{ amount: '100.10' }, { amount: '149.90', remise: '25.00' }])
    ).toEqual({ amount: 300, paid: 250, discount: 25, remaining: 25 })
    expect(invoiceBalance('0.30', [{ amount: '0.10' }, { amount: '0.20' }]).remaining).toBe(0)
  })
  it('rejects malformed months and handles February boundaries', () => {
    expect(() => monthBounds('2026-13')).toThrow()
    expect(monthBounds('2028-02').end.toISOString()).toBe('2028-03-01T00:00:00.000Z')
  })
  it('rejects reversed and non-normalized time strings', () => {
    expect(validTimes('9:00', '10:00')).toBe(false)
    expect(validTimes('20:00', '18:00')).toBe(false)
    expect(validTimes('24:00', '25:00')).toBe(false)
    expect(validTimes('18:00', '19:30')).toBe(true)
  })
  it('allows adjacent lessons and rejects intersections on the same day', () => {
    const a = { dayOfWeek: 0, startTime: '18:00', endTime: '19:00' }
    expect(overlaps(a, { ...a, startTime: '19:00', endTime: '20:00' })).toBe(false)
    expect(overlaps(a, { ...a, startTime: '18:30', endTime: '20:00' })).toBe(true)
    expect(overlaps(a, { ...a, dayOfWeek: 1 })).toBe(false)
  })
  it('groups overdue reminders in weekly idempotent stages', () => {
    const due = new Date('2026-11-05T12:00:00Z')
    expect(reminderStage(due, '2026-11-01', 3, 7)).toBeNull()
    expect(reminderStage(due, '2026-11-02', 3, 7)).toBe('BEFORE')
    expect(reminderStage(due, '2026-11-05', 3, 7)).toBe('DUE')
    expect(reminderStage(due, '2026-11-06', 3, 7)).toBe('OVERDUE-0')
    expect(reminderStage(due, '2026-11-12', 3, 7)).toBe('OVERDUE-0')
    expect(reminderStage(due, '2026-11-13', 3, 7)).toBe('OVERDUE-1')
  })
  it("uses Casablanca's calendar date at UTC boundaries", () => {
    expect(centreDate(new Date('2026-11-14T23:30:00Z'))).toBe('2026-11-15')
  })
})
