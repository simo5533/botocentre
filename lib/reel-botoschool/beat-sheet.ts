/**
 * Beat sheet verrouillé — 30s BotoSchool · sync VO / motion
 * Timestamps en ms depuis t=0
 */

export const BEAT = {
  // Hook 0–3s
  hook_whatsapp: 0,
  hook_excel: 300,
  hook_papiers_appels: 600,
  hook_absences_retards: 1000,
  hook_notifs: 1400,
  hook_plume: 2000,
  hook_suck: 2600,

  // Problèmes 3–8s
  prob_card1: 3000,
  prob_card1_sub: 3800,
  prob_card2: 4500,
  prob_card2_badge: 5300,
  prob_card3: 6000,
  prob_card3_sub: 6800,
  prob_plume_connect: 7400,
  prob_boto: 7200,

  // Transformation 8–13s
  sol_plume_wipe: 8000,
  sol_suck: 8400,
  sol_data: 8900,
  sol_glow: 9400,
  sol_dashboard: 10000,
  sol_stats: 10600,
  sol_notifs: 11200,
  sol_transport: 11800,
  sol_boto: 12400,

  // Plateforme 13–21s
  plat_core: 13000,
  plat_admin: 13700,
  plat_parents: 14500,
  plat_prof: 15300,
  plat_eleves: 16100,
  plat_transport: 17000,
  plat_data: 18000,
  plat_notif_parent: 19000,
  plat_global: 20000,

  // Bénéfices 21–27s
  ben_time: 21000,
  ben_comm: 21800,
  ben_transport: 22600,
  ben_pilot: 23400,
  ben_suivi: 24200,
  ben_group: 25000,
  ben_plume_cta: 26000,

  // CTA 27–30s
  cta_plume: 27000,
  cta_logo: 27600,
  cta_slogan: 28200,
  cta_site: 28800,
  cta_button: 29200,
  cta_pulse: 29600,
} as const

/** Frontières de scène — plume push sans noir */
export const SCENE_BOUNDARIES_MS = [3000, 8000, 13000, 21000, 27000] as const

export const BOTO_MOMENTS_MS = [BEAT.prob_boto, BEAT.sol_boto, BEAT.plat_notif_parent, BEAT.plat_core + 500, BEAT.cta_button] as const

export function beatSeg(elapsedMs: number, startMs: number, endMs: number): number {
  if (endMs <= startMs) return elapsedMs >= startMs ? 1 : 0
  return Math.max(0, Math.min((elapsedMs - startMs) / (endMs - startMs), 1))
}

/** Progress 0→1 pendant transition plume (~450ms) à une frontière de scène */
export function sceneBoundaryPlume(elapsedMs: number): number {
  for (const b of SCENE_BOUNDARIES_MS) {
    if (elapsedMs >= b && elapsedMs < b + 450) return (elapsedMs - b) / 450
  }
  return -1
}

/** Index bénéfice actif depuis beat sheet */
export function activeBenefitIndex(elapsedMs: number): number {
  if (elapsedMs < BEAT.ben_comm) return 0
  if (elapsedMs < BEAT.ben_transport) return 1
  if (elapsedMs < BEAT.ben_pilot) return 2
  if (elapsedMs < BEAT.ben_suivi) return 3
  return 4
}

/** Index rôle plateforme actif */
export function activePlatformIndex(elapsedMs: number): number {
  if (elapsedMs < BEAT.plat_parents) return 0
  if (elapsedMs < BEAT.plat_prof) return 1
  if (elapsedMs < BEAT.plat_eleves) return 2
  if (elapsedMs < BEAT.plat_transport) return 3
  return 4
}
