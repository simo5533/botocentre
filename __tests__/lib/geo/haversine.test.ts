import { haversineMeters } from '@/lib/geo/haversine'

describe('haversineMeters', () => {
  it('returns 0 for identical points', () => {
    expect(haversineMeters(48.8566, 2.3522, 48.8566, 2.3522)).toBe(0)
  })

  it('is approximately 500m for a short northward offset', () => {
    // ~0.0045° latitude ≈ 500 m at equator; Paris latitude similar order
    const d = haversineMeters(48.8566, 2.3522, 48.8611, 2.3522)
    expect(d).toBeGreaterThan(450)
    expect(d).toBeLessThan(550)
  })
})
