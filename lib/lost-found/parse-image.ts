import { parseStudentPhotoDataUrl } from '@/lib/student-photo'

export type LostFoundImageParseResult =
  | { imageUrl: string | null }
  | { error: string }

/** Valide une photo optionnelle (data URL) pour objets perdus / trouvés. */
export function parseOptionalLostFoundImage(raw: unknown): LostFoundImageParseResult {
  if (raw == null || raw === '') return { imageUrl: null }
  if (typeof raw !== 'string') return { error: 'Photo invalide.' }
  const parsed = parseStudentPhotoDataUrl(raw)
  if (parsed.ok === false) return { error: parsed.error }
  return { imageUrl: parsed.dataUrl }
}
