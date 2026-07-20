/**
 * Affectation de salles à l'emploi du temps selon l'effectif de la classe.
 */

export type ScheduleRoom = {
  name: string
  zone: string | null
  capacity: number
}

export function roomDisplayName(room: Pick<ScheduleRoom, 'name' | 'zone'>): string {
  return room.zone ? `${room.name} · ${room.zone}` : room.name
}

/** Effectif utilisé pour choisir une salle : élèves inscrits, sinon capacité prévue de la classe. */
export function classHeadcountForRoom(studentCount: number, classCapacity: number): number {
  const enrolled = Math.max(0, studentCount)
  if (enrolled > 0) return enrolled
  return Math.max(1, classCapacity)
}

/**
 * Choisit la plus petite salle libre dont la capacité couvre l'effectif.
 */
export function pickRoomForClassHeadcount(
  rooms: ScheduleRoom[],
  headcount: number,
  isBusy: (displayName: string) => boolean
): string | null {
  const candidates = rooms
    .filter((r) => r.capacity >= headcount)
    .map((r) => ({ display: roomDisplayName(r), capacity: r.capacity }))
    .filter((r) => !isBusy(r.display))
    .sort((a, b) => a.capacity - b.capacity)

  if (candidates.length === 0) return null

  const minCapacity = candidates[0]!.capacity
  const best = candidates.filter((r) => r.capacity === minCapacity)
  return best[Math.floor(Math.random() * best.length)]!.display
}

export function findRoomByDisplayName(
  rooms: ScheduleRoom[],
  displayName: string
): ScheduleRoom | undefined {
  const norm = displayName.trim().toLowerCase()
  return rooms.find((r) => roomDisplayName(r).toLowerCase() === norm)
}

export function isRoomLargeEnoughForHeadcount(
  room: ScheduleRoom | undefined,
  headcount: number
): boolean {
  if (!room) return true
  return room.capacity >= headcount
}
