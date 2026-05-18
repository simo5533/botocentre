import { parseStudentPhotoDataUrl } from '@/lib/student-photo'

/** Valide une photo optionnelle (data URL) pour objets perdus / trouvés. */
export function parseOptionalLostFoundImage(
  raw: unknown
): { ok: true; imageUrl: string | null } | { ok: false; error: string } {
  if (raw == null || raw === '') return { ok: true, imageUrl: null }
  if (typeof raw !== 'string') return { ok: false, error: 'Photo invalide.' }
  const parsed = parseStudentPhotoDataUrl(raw)
  if (!parsed.ok) return { ok: false, error: parsed.error }
  return { ok: true, imageUrl: parsed.dataUrl }
}
