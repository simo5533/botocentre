/** Helpers timing motion — progress 0→1 dans une fenêtre [start, end] */

export function seg(progress: number, start: number, end: number): number {
  if (end <= start) return progress >= start ? 1 : 0
  return Math.max(0, Math.min((progress - start) / (end - start), 1))
}

export function sceneMs(elapsedMs: number, sceneStartMs: number): number {
  return Math.max(0, elapsedMs - sceneStartMs)
}

export function sceneSec(elapsedMs: number, sceneStartMs: number): number {
  return sceneMs(elapsedMs, sceneStartMs) / 1000
}

export function easeOutCubic(t: number): number {
  return 1 - (1 - t) ** 3
}

export function springish(t: number): number {
  const e = easeOutCubic(t)
  return e + Math.sin(t * Math.PI) * 0.06 * (1 - t)
}
